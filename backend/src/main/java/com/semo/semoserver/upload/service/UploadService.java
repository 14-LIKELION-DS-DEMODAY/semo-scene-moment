package com.semo.semoserver.upload.service;

import com.semo.semoserver.comment.repository.CommentRepository;
import com.semo.semoserver.global.exception.CustomException;
import com.semo.semoserver.global.exception.ErrorCode;
import com.semo.semoserver.global.image.ImageSanitizer;
import com.semo.semoserver.global.storage.FileStorage;
import com.semo.semoserver.like.repository.PhotoLikeRepository;
import com.semo.semoserver.moment.dto.MomentCount;
import com.semo.semoserver.moment.dto.MomentListItem;
import com.semo.semoserver.moment.entity.Moment;
import com.semo.semoserver.moment.repository.MomentQueryRepository;
import com.semo.semoserver.moment.service.MomentRecalculator;
import com.semo.semoserver.participant.entity.Participant;
import com.semo.semoserver.participant.service.SemoAccessChecker;
import com.semo.semoserver.photo.entity.Photo;
import com.semo.semoserver.photo.entity.PhotoMatchStatus;
import com.semo.semoserver.photo.repository.PhotoQueryRepository;
import com.semo.semoserver.semo.entity.Semo;
import com.semo.semoserver.semo.repository.SemoRepository;
import com.semo.semoserver.upload.dto.PhotoUploadResponse;
import com.semo.semoserver.upload.dto.UploadResultResponse;
import com.semo.semoserver.upload.dto.UploadStartResponse;
import com.semo.semoserver.upload.dto.UploadStatusResponse;
import com.semo.semoserver.upload.entity.UploadBatch;
import com.semo.semoserver.upload.repository.UploadBatchRepository;
import com.semo.semoserver.upload.repository.UploadPhotoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UploadService {

    private static final List<PhotoMatchStatus> REVIEW_STATUSES =
            List.of(PhotoMatchStatus.NEEDS_REVIEW, PhotoMatchStatus.UNCLASSIFIED);

    private final SemoRepository semoRepository;
    private final SemoAccessChecker accessChecker;
    private final UploadBatchRepository uploadBatchRepository;
    private final UploadPhotoRepository uploadPhotoRepository;
    private final PhotoQueryRepository photoQueryRepository;
    private final MomentQueryRepository momentRepository;
    private final ImageSanitizer imageSanitizer;
    private final PhotoMetadataReader metadataReader;
    private final FileStorage fileStorage;
    private final MomentRecalculator momentRecalculator;
    private final PhotoLikeRepository photoLikeRepository;
    private final CommentRepository commentRepository;
    private final AnalysisRunner analysisRunner;

    // 1. 업로드 시작
    @Transactional
    public UploadStartResponse start(Long guestId, Long semoId, int totalCount) {
        Semo semo = semoRepository.findById(semoId)
                .orElseThrow(() -> new CustomException(ErrorCode.SEMO_NOT_FOUND));
        Participant me = accessChecker.getMyParticipant(semoId, guestId);
        UploadBatch batch = uploadBatchRepository.save(UploadBatch.create(semo, me, totalCount));
        return new UploadStartResponse(batch.getId());
    }

    // 2. 사진 1장 저장: 원본에서 촬영 정보 읽기 → 메타데이터 지운 사본 저장
    //    실패해도 실패 개수는 남도록 CustomException은 롤백하지 않음
    @Transactional(noRollbackFor = CustomException.class)
    public PhotoUploadResponse uploadPhoto(Long guestId, Long uploadId, MultipartFile file) {
        UploadBatch batch = getMyBatch(guestId, uploadId);
        if (!batch.isUploading()) {
            throw new CustomException(ErrorCode.UPLOAD_NOT_IN_PROGRESS);
        }
        if (batch.getSuccessCount() >= batch.getTotalCount()) {
            throw new CustomException(ErrorCode.TOO_MANY_FILES);
        }
        if (file == null || file.isEmpty()) {
            throw new CustomException(ErrorCode.INVALID_INPUT);
        }

        try {
            PhotoMetadataReader.PhotoMetadata meta = metadataReader.read(file.getBytes());
            ImageSanitizer.SanitizedImage clean = imageSanitizer.stripMetadata(file);
            int[] size = metadataReader.readSize(clean.bytes());
            String key = fileStorage.upload(clean.bytes(), "photos/" + batch.getSemo().getId(), clean.extension());

            Photo photo = uploadPhotoRepository.save(Photo.upload(
                    batch.getSemo(), batch.getParticipant(), batch,
                    key, originalName(file), clean.contentType(),
                    size[0], size[1], meta.takenAt(), meta.latitude(), meta.longitude()));

            batch.increaseSuccess();
            return new PhotoUploadResponse(photo.getId(), batch.getSuccessCount(), batch.getFailCount());
        } catch (CustomException e) {
            batch.increaseFail();
            throw e;
        } catch (IOException e) {
            batch.increaseFail();
            throw new CustomException(ErrorCode.UNSUPPORTED_FILE_TYPE);
        }
    }

    // 3. 업로드 완료 → ANALYZING으로 바꾸고 바로 응답, 분석은 백그라운드에서
    @Transactional
    public UploadStatusResponse complete(Long guestId, Long uploadId) {
        UploadBatch batch = getMyBatch(guestId, uploadId);
        if (!batch.isUploading()) {
            return UploadStatusResponse.from(batch); // 이미 완료 요청된 업로드
        }
        if (batch.getSuccessCount() == 0) {
            throw new CustomException(ErrorCode.INVALID_INPUT);
        }
        batch.startAnalysis();
        runAnalysisAfterCommit(batch.getId());
        return UploadStatusResponse.from(batch);
    }

    // 4. 분석 다시 시도 (실패한 업로드만)
    @Transactional
    public UploadStatusResponse retry(Long guestId, Long uploadId) {
        UploadBatch batch = getMyBatch(guestId, uploadId);
        if (!batch.isFailed()) {
            throw new CustomException(ErrorCode.UPLOAD_NOT_FAILED);
        }
        batch.startAnalysis();
        runAnalysisAfterCommit(batch.getId());
        return UploadStatusResponse.from(batch);
    }

    // 5. 업로드 취소: 이번 업로드 사진과 파일을 지우고 CANCELED로
    //    분석 중이어도 가능. 분석과 동시에 돌지 않게 업로드 행을 잠그고 처리
    //    (분석이 먼저 잠갔으면 끝날 때까지 기다린 뒤, 이미 COMPLETED면 409)
    @Transactional
    public UploadStatusResponse cancel(Long guestId, Long uploadId) {
        UploadBatch batch = uploadBatchRepository.findByIdForUpdate(uploadId)
                .orElseThrow(() -> new CustomException(ErrorCode.UPLOAD_NOT_FOUND));
        checkMine(guestId, batch);
        if (batch.isCanceled()) {
            return UploadStatusResponse.from(batch); // 이미 취소됨
        }
        if (!batch.canCancel()) {
            throw new CustomException(ErrorCode.UPLOAD_NOT_IN_PROGRESS);
        }

        List<Photo> photos = uploadPhotoRepository.findBatchPhotos(batch.getId());
        Set<Long> momentIds = new LinkedHashSet<>();
        List<String> storageKeys = new ArrayList<>();

        for (Photo photo : photos) {
            Moment moment = photo.getMoment();
            if (moment != null) {
                momentIds.add(moment.getId());
                if (moment.getRepresentativePhoto() != null
                        && moment.getRepresentativePhoto().getId().equals(photo.getId())) {
                    moment.changeRepresentativePhoto(null);
                }
            }
            // 사진을 가리키는 행 먼저 정리 (B의 사진 삭제와 같은 순서)
            photoLikeRepository.deleteAllByPhotoId(photo.getId());
            commentRepository.deleteAllByPhotoId(photo.getId());
            storageKeys.add(photo.getStorageKey());
        }

        uploadPhotoRepository.deleteAll(photos);
        uploadPhotoRepository.flush();
        for (Long momentId : momentIds) {
            momentRecalculator.recalculate(momentId);
        }

        batch.cancel();
        deleteFilesAfterCommit(storageKeys);
        return UploadStatusResponse.from(batch);
    }

    // 6. 분석 상태 조회
    public UploadStatusResponse getStatus(Long guestId, Long uploadId) {
        return UploadStatusResponse.from(getMyBatch(guestId, uploadId));
    }

    // 7. 매칭 결과
    public UploadResultResponse getResult(Long guestId, Long uploadId) {
        UploadBatch batch = getMyBatch(guestId, uploadId);
        Long semoId = batch.getSemo().getId();

        Map<Long, Long> participantCounts = photoQueryRepository.countParticipantsByMoment(semoId).stream()
                .collect(Collectors.toMap(MomentCount::momentId, MomentCount::count));

        List<MomentListItem> moments = momentRepository.findAllById(uploadPhotoRepository.findMomentIdsByBatch(batch.getId()))
                .stream()
                .sorted(Comparator.comparing(Moment::getStartAt))
                .map(m -> new MomentListItem(
                        m.getId(),
                        m.getName(),
                        m.getStartAt(),
                        m.getPhotoCount(),
                        participantCounts.getOrDefault(m.getId(), 0L),
                        m.getRepresentativePhoto() == null ? null
                                : fileStorage.getUrl(m.getRepresentativePhoto().getStorageKey())))
                .toList();

        long reviewCount = uploadPhotoRepository.countByUploadBatch_IdAndMatchStatusIn(batch.getId(), REVIEW_STATUSES);
        return new UploadResultResponse(batch.getNewMomentCount(), batch.getSuccessCount(), reviewCount, moments);
    }

    // ANALYZING이 저장된 뒤에 분석 시작 (저장 전에 시작하면 분석 쪽에서 상태를 못 봄)
    private void runAnalysisAfterCommit(Long batchId) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            analysisRunner.run(batchId);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                analysisRunner.run(batchId);
            }
        });
    }

    // DB 삭제가 확정된 뒤에 파일 삭제
    private void deleteFilesAfterCommit(List<String> storageKeys) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            storageKeys.forEach(fileStorage::delete);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                storageKeys.forEach(fileStorage::delete);
            }
        });
    }

    // 내가 시작한 업로드만
    private UploadBatch getMyBatch(Long guestId, Long uploadId) {
        UploadBatch batch = uploadBatchRepository.findById(uploadId)
                .orElseThrow(() -> new CustomException(ErrorCode.UPLOAD_NOT_FOUND));
        checkMine(guestId, batch);
        return batch;
    }

    private void checkMine(Long guestId, UploadBatch batch) {
        Participant me = accessChecker.getMyParticipant(batch.getSemo().getId(), guestId);
        if (!batch.getParticipant().getId().equals(me.getId())) {
            throw new CustomException(ErrorCode.FORBIDDEN);
        }
    }

    private String originalName(MultipartFile file) {
        String name = file.getOriginalFilename();
        if (name == null || name.isBlank()) {
            return "photo";
        }
        return name.length() > 255 ? name.substring(name.length() - 255) : name;
    }
}