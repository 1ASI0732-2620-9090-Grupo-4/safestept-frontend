package com.safestep.e2e.support;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;

/**
 * Reproduces the variant assignment of the backend (user key = salted SHA-256 of the username; variant = SHA-256 of
 * the experiment name and the key). Because the assignment is deterministic, a scenario can pick a player that belongs
 * to the variant it wants to exercise instead of registering players until it gets lucky.
 */
public final class ExperimentVariants {

  private static final int MAX_TRIES = 500;

  private ExperimentVariants() {
  }

  /** Returns the variant of the given experiment for the given username. */
  public static String variantOf(String experiment, String username) {
    List<String> variants = variantsOf(experiment);
    long bucket = Integer.toUnsignedLong(ByteBuffer.wrap(sha256(experiment + ":" + userKey(username)), 0, 4).getInt());
    return variants.get((int) (bucket % variants.size()));
  }

  /** Returns an unused e-mail whose owner would be assigned to the given variant of the experiment. */
  public static String emailInVariant(String experiment, String variant) {
    for (int attempt = 0; attempt < MAX_TRIES; attempt++) {
      String email = Player.randomEmail();
      if (variant.equals(variantOf(experiment, email))) {
        return email;
      }
    }
    throw new IllegalStateException("No e-mail found for variant " + variant + " of " + experiment);
  }

  private static List<String> variantsOf(String experiment) {
    return switch (experiment) {
      case "welcome-guide" -> List.of("A", "B");
      case "coupon-price" -> List.of("A", "B", "C");
      default -> throw new IllegalArgumentException("Unknown experiment " + experiment);
    };
  }

  private static String userKey(String username) {
    String salt = System.getProperty("e2e.experiments.salt", "safestep-experiments-salt");
    return HexFormat.of().formatHex(sha256(salt + ":" + username)).substring(0, 16);
  }

  private static byte[] sha256(String text) {
    try {
      return MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}
