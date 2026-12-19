package com.semo.semoserver.upload.service;

import com.semo.semoserver.global.exception.ErrorCode;
import com.semo.semoserver.upload.entity.AnalysisStep;
import com.semo.semoserver.upload.entity.UploadBatch;
import com.semo.semoserver.upload.entity.UploadStatus;
import com.semo.semoserver.upload.repository.UploadBatchRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 분석 단계마다 트랜잭션을 따로 나눠서,
 * 단계 변경은 바로 보이고 분석이 실패해도 FAILED는 남게 한다.
 * 취소와 동시에 돌지 않도록 업로드 행을 잠그고 상태를 확인한다.
 */
@Component
@RequiredArgsConstructor
public class AnalysisWorker {

    private final UploadBatchRepository uploadBatchRepository;
    private final MomentMatcher momentMatcher;

    // 테스트용: true면 업로드마다 첫 분석을 일부러 실패시킴 (다시 시도하면 성공)
    @Value("${semo.analysis.force-fail-first:false}")
    private boolean forceFailFirst;

    private final Set<Long> forcedFailures = ConcurrentHashMap.newKeySet();

    // 분석 중인 업로드면 MATCHING 단계로 (취소됐으면 false → 분석 안 함)
    @Transactional
    public boolean moveToMatching(Long batchId) {
        return uploadBatchRepository.findByIdForUpdate(batchId)
                .filter(b -> b.getStatus() == UploadStatus.ANALYZING)
                .map(b -> {
                    b.changeStep(AnalysisStep.MATCHING);
                    return true;
                })
                .orElse(false);
    }

    // 매칭 → 완료
    @Transactional
    public void analyze(Long batchId) {
        UploadBatch batch = uploadBatchRepository.findByIdForUpdate(batchId).orElse(null);
        if (batch == null || batch.getStatus() != UploadStatus.ANALYZING) {
            return; // 그사이 취소됨
        }
        if (forceFailFirst && forcedFailures.add(batchId)) {
            throw new IllegalStateException("테스트용 강제 실패 (semo.analysis.force-fail-first)");
        }
        MomentMatcher.MatchResult result = momentMatcher.match(batch);
        batch.changeStep(AnalysisStep.BUILDING);
        batch.complete(result.newMomentCount(), result.addedPhotoCount());
        batch.getSemo().touchActivity();
    }

    // 분석 트랜잭션이 롤백된 뒤 따로 FAILED 저장
    @Transactional
    public void markFailed(Long batchId) {
        uploadBatchRepository.findByIdForUpdate(batchId)
                .filter(b -> b.getStatus() == UploadStatus.ANALYZING)
                .ifPresent(b -> b.fail(ErrorCode.ANALYSIS_FAILED.getMessage()));
    }
}