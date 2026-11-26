package com.safestep.e2e.support;

import java.util.UUID;

/** The player created by the scenario; a unique e-mail keeps the suite repeatable on a persistent database. */
public class Player {

  private String email = randomEmail();

  public String email() {
    return email;
  }

  /** Replaces the e-mail, used when a scenario needs a player that belongs to a given experiment variant. */
  public void useEmail(String email) {
    this.email = email;
  }

  public String password() {
    return E2eConfig.PLAYER_PASSWORD;
  }

  /** Returns a new unique e-mail for a player. */
  public static String randomEmail() {
    return "e2e-" + UUID.randomUUID().toString().substring(0, 8) + "@safestep.test";
  }
}
