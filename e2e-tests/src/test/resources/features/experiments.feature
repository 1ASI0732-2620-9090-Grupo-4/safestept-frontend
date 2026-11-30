@system @experiments @TS35 @US62 @US63 @US64 @US65
Feature: Experiments of chapter 8
  As the SafeStep team I want every variant of an experiment to keep the core flow working
  so that learning from an experiment never breaks simulations, SafeCoins or coupons

  @welcome-guide
  Scenario: A new player in the guide variant sees the welcome guide and finishes it
    Given a new player who belongs to variant "B" of the "welcome-guide" experiment
    And a registered player who is signed in
    Then the dashboard shows the welcome guide
    When the player goes through the three steps of the welcome guide
    Then the welcome guide is no longer shown

  @welcome-guide
  Scenario: A new player in the guide variant can skip the guide
    Given a new player who belongs to variant "B" of the "welcome-guide" experiment
    And a registered player who is signed in
    When the player skips the welcome guide
    Then the welcome guide is no longer shown

  @welcome-guide
  Scenario: A new player in the control variant sees the dashboard without the guide
    Given a new player who belongs to variant "A" of the "welcome-guide" experiment
    And a registered player who is signed in
    Then the dashboard does not show the welcome guide

  @welcome-guide
  Scenario Outline: The core flow works in each variant of the welcome guide
    Given a new player who belongs to variant "<variant>" of the "welcome-guide" experiment
    And a registered player who is signed in
    When the player completes a simulation worth at least 150 SafeCoins answering every question correctly
    Then the result panel shows an accuracy of 100 percent
    And the player earned the full reward of that simulation

    Examples:
      | variant |
      | A       |
      | B       |

  @notice
  Scenario: A new player sees the usage notice and accepts it
    Given a registered player who is signed in
    Then the dashboard shows the usage notice
    When the player accepts the usage notice
    Then the usage notice is no longer shown

  @notice
  Scenario: A player who declines the usage notice no longer sees the welcome guide
    Given a new player who belongs to variant "B" of the "welcome-guide" experiment
    And a registered player who is signed in
    When the player declines the usage notice
    Then the usage notice is no longer shown
    And the welcome guide is no longer shown

  @exit-survey
  Scenario: A player who leaves a simulation unfinished is asked why and can skip the question
    Given a registered player who is signed in
    When the player answers the first question of a simulation and leaves it unfinished
    Then the exit question is shown
    When the player skips the exit question
    Then the player is back on the simulations list

  @exit-survey
  Scenario: A player who leaves a simulation unfinished can say why
    Given a registered player who is signed in
    When the player answers the first question of a simulation and leaves it unfinished
    Then the exit question is shown
    When the player answers that the simulation is "too-long"
    Then the player is back on the simulations list

  # Requires the backend to run with SAFESTEP_EXPERIMENT_COUPON_PRICE=true
  @coupon-price
  Scenario Outline: The first coupon is offered at the price of the player's variant
    Given a new player who belongs to variant "<variant>" of the "coupon-price" experiment
    And a registered player who is signed in
    When the player completes a simulation worth at least 150 SafeCoins answering every question correctly
    And the player opens the coupon redemption page
    Then the first coupon is offered for <price> SafeCoins

    Examples:
      | variant | price |
      | A       | 100   |
      | B       | 150   |
      | C       | 200   |

  @coupon-price
  Scenario Outline: A player pays exactly the price of the variant when redeeming the first coupon
    Given a new player who belongs to variant "<variant>" of the "coupon-price" experiment
    And a registered player who is signed in
    When the player completes a simulation worth at least 150 SafeCoins answering every question correctly
    And the player opens the coupon redemption page
    And the player redeems the first coupon
    Then the balance drops by <price> SafeCoins

    Examples:
      | variant | price |
      | A       | 100   |
      | B       | 150   |

  @coupon-price
  Scenario: A player in the highest price variant cannot afford the first coupon after one simulation
    Given a new player who belongs to variant "C" of the "coupon-price" experiment
    And a registered player who is signed in
    When the player completes a simulation worth at least 150 SafeCoins answering every question correctly
    And the player opens the coupon redemption page
    Then the first coupon cannot be redeemed

  @experiments-panel
  Scenario: An administrator sees how many users each variant has and no results
    Given an administrator who is signed in
    When the administrator opens the experiments panel
    Then the panel lists the "welcome-guide" experiment with its variants
    And the panel shows no results of the experiments
