package com.semo.semoserver.upload.service;

import com.semo.semoserver.upload.config.AnalysisAsyncConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

/**
 * 분석을 백그라운드에서 실행한다. 실패하면 FAILED로 남겨서 다시 시도할 수 있게 한다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AnalysisRunner {

    private final AnalysisWorker worker;

    // 테스트용: 분석 시작 전 대기 시간(초). 분석 중 화면·분석 중 취소 확인용
    @Value("${semo.analysis.test-delay-seconds:0}")
    private int testDelaySeconds;

    @Async(AnalysisAsyncConfig.EXECUTOR)
    public void run(Long batchId) {
        waitForTest();
        try {
            if (!worker.moveToMatching(batchId)) {
                return;
            }
            worker.analyze(batchId);
        } catch (RuntimeException e) {
            log.error("analysis failed. uploadId={}", batchId, e);
            worker.markFailed(batchId);
        }
    }

    private void waitForTest() {
        if (testDelaySeconds <= 0) {
            return;
        }
        try {
            Thread.sleep(testDelaySeconds * 1000L);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}