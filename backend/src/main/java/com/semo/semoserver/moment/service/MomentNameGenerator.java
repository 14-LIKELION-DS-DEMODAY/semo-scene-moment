package com.semo.semoserver.moment.service;

import com.semo.semoserver.moment.repository.MomentQueryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

/**
 * 새 Moment 기본 이름 "Moment N"을 정한다.
 * N = 세모 안 "Moment 숫자" 이름 중 가장 큰 숫자 + 1
 * 사용자가 바꾼 이름은 계산에서 빠진다.
 */
@Component
@RequiredArgsConstructor
public class MomentNameGenerator {

    private static final String PREFIX = "Moment ";
    private static final Pattern DEFAULT_NAME = Pattern.compile("^Moment (\\d{1,9})$");

    private final MomentQueryRepository momentRepository;

    // 새 Moment 1개 이름
    public String next(Long semoId) {
        return PREFIX + (maxNumber(semoId) + 1);
    }

    // 한 번에 여러 개 만들 때
    public List<String> next(Long semoId, int count) {
        int start = maxNumber(semoId) + 1;
        return IntStream.range(0, count)
                .mapToObj(i -> PREFIX + (start + i))
                .toList();
    }

    public int maxNumber(Long semoId) {
        return momentRepository.findDefaultNames(semoId).stream()
                .map(DEFAULT_NAME::matcher)
                .filter(Matcher::matches)
                .mapToInt(m -> Integer.parseInt(m.group(1)))
                .max()
                .orElse(0);
    }
}
