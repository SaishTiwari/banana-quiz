
package com.bananaquiz.service;

public record JourneyLevelConfig(
        int level,
        int requiredCorrectAnswers,
        int timeLimitSeconds,
        int xpReward
) {

    private static final int MAX_LEVEL = 10;

    private static final int[] TIME_LIMITS = {
            30, 45, 60, 60, 60,
            75, 90, 105, 120, 120
    };

    public static JourneyLevelConfig forLevel(int level) {

        if (level < 1 || level > MAX_LEVEL) {
            throw new IllegalArgumentException(
                    "Invalid Journey level: " + level
            );
        }

        int requiredAnswers = level;

        int timeLimit = TIME_LIMITS[level - 1];

        int xpReward = level * 50;

        return new JourneyLevelConfig(
                level,
                requiredAnswers,
                timeLimit,
                xpReward
        );
    }
}
