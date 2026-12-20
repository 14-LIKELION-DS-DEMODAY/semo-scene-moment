package com.semo.semoserver.upload.repository;

import com.semo.semoserver.upload.entity.UploadBatch;
import com.semo.semoserver.upload.entity.UploadStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UploadBatchRepository extends JpaRepository<UploadBatch, Long> {

    List<UploadBatch> findAllByStatus(UploadStatus status);

    // 취소와 분석이 동시에 돌지 않도록 업로드 행을 잠그고 조회
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from UploadBatch b where b.id = :id")
    Optional<UploadBatch> findByIdForUpdate(@Param("id") Long id);
}