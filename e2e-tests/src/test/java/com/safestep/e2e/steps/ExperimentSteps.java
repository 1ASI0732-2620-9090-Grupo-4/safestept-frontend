package com.safestep.e2e.steps;

import static org.assertj.core.api.Assertions.assertThat;

import com.safestep.e2e.pages.AppShellPage;
import com.safestep.e2e.pages.CatalogPages;
import com.safestep.e2e.pages.SimulationPages;
import com.safestep.e2e.support.Browser;
import com.safestep.e2e.support.ExperimentVariants;
import com.safestep.e2e.support.Journey;
import com.safestep.e2e.support.Player;
import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import java.time.Duration;
import org.openqa.selenium.By;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.WebDriverWait;

/** Exercises the experiments of chapter 8 in the browser: welcome guide, exit survey, coupon price and the panel. */
public class ExperimentSteps {

  private static final By GUIDE = By.cssSelector("[data-testid='welcome-guide']");
  private static final By GUIDE_NEXT = By.cssSelector("[data-testid='welcome-guide-next']");
  private static final By GUIDE_SKIP = By.cssSelector("[data-testid='welcome-guide-skip']");
  private static final By NOTICE = By.cssSelector("[data-testid='experiment-notice']");
  private static final By NOTICE_ACCEPT = By.cssSelector("[data-testid='experiment-notice-accept']");
  private static final By NOTICE_DECLINE = By.cssSelector("[data-testid='experiment-notice-decline']");
  private static final By EXIT_SURVEY = By.cssSelector("[data-testid='exit-survey']");
  private static final By EXIT_SKIP = By.cssSelector("[data-testid='exit-skip']");
  private static final By EXIT_SEND = By.cssSelector("[data-testid='exit-send']");
  private static final By EXPERIMENTS_PANEL = By.cssSelector("[data-testid='experiments-page']");
  private static final String FIRST_COUPON_TITLE = "5% de descuento en toda la tienda";
  private static final Duration TIMEOUT = Duration.ofSeconds(15);
  // The negative checks wait this long, so that an answer that arrives late from the backend is still noticed.
  private static final long ABSENCE_WAIT_MILLIS = 2500;

  private final Browser browser;
  private final Player player;
  private final Journey journey;
  private final AppShellPage shell;

  public ExperimentSteps(Browser browser, Player player, Journey journey) {
    this.browser = browser;
    this.player = player;
    this.journey = journey;
    this.shell = new AppShellPage(browser);
  }

  @Given("a new player who belongs to variant {string} of the {string} experiment")
  public void aNewPlayerWhoBelongsToVariant(String variant, String experiment) {
    player.useEmail(ExperimentVariants.emailInVariant(experiment, variant));
  }

  @Then("the dashboard shows the welcome guide")
  public void theDashboardShowsTheWelcomeGuide() {
    assertThat(browser.waitVisible(GUIDE).isDisplayed()).isTrue();
  }

  @Then("the dashboard does not show the welcome guide")
  public void theDashboardDoesNotShowTheWelcomeGuide() throws InterruptedException {
    browser.waitVisible(AppShellPage.DASHBOARD_HERO);
    Thread.sleep(ABSENCE_WAIT_MILLIS);
    assertThat(browser.isPresent(GUIDE)).isFalse();
  }

  @When("the player goes through the three steps of the welcome guide")
  public void thePlayerGoesThroughTheThreeSteps() {
    for (int step = 0; step < 3; step++) {
      browser.click(browser.waitClickable(GUIDE_NEXT));
    }
  }

  @When("the player skips the welcome guide")
  public void thePlayerSkipsTheWelcomeGuide() {
    browser.click(browser.waitClickable(GUIDE_SKIP));
  }

  @Then("the welcome guide is no longer shown")
  public void theWelcomeGuideIsNoLongerShown() {
    new WebDriverWait(browser.driver(), TIMEOUT).until(driver -> !browser.isPresent(GUIDE));
    assertThat(browser.isPresent(GUIDE)).isFalse();
  }

  @Then("the dashboard shows the usage notice")
  public void theDashboardShowsTheUsageNotice() {
    assertThat(browser.waitVisible(NOTICE).isDisplayed()).isTrue();
  }

  @When("the player accepts the usage notice")
  public void thePlayerAcceptsTheUsageNotice() {
    browser.click(browser.waitClickable(NOTICE_ACCEPT));
  }

  @When("the player declines the usage notice")
  public void thePlayerDeclinesTheUsageNotice() {
    browser.click(browser.waitClickable(NOTICE_DECLINE));
  }

  @Then("the usage notice is no longer shown")
  public void theUsageNoticeIsNoLongerShown() {
    new WebDriverWait(browser.driver(), TIMEOUT).until(driver -> !browser.isPresent(NOTICE));
    assertThat(browser.isPresent(NOTICE)).isFalse();
  }

  @When("the player answers the first question of a simulation and leaves it unfinished")
  public void thePlayerAnswersTheFirstQuestionAndLeaves() {
    shell.goToSimulations();
    browser.click(browser.waitAll(CatalogPages.SIMULATION_CARD).get(0).findElement(SimulationPages.START_LINK));
    WebElement question = browser.waitAll(SimulationPages.STEP_CARD).get(0);
    browser.click(question.findElements(SimulationPages.OPTION).get(0));
    browser.click(browser.waitClickable(AppShellPage.SIMULATIONS_NAV_LINK));
  }

  @Then("the exit question is shown")
  public void theExitQuestionIsShown() {
    assertThat(browser.waitVisible(EXIT_SURVEY).isDisplayed()).isTrue();
  }

  @When("the player skips the exit question")
  public void thePlayerSkipsTheExitQuestion() {
    browser.click(browser.waitClickable(EXIT_SKIP));
  }

  @When("the player answers that the simulation is {string}")
  public void thePlayerAnswersTheReason(String reason) {
    // The native radio input of a Material radio button is hidden; its label is what a person clicks.
    browser.click(browser.waitClickable(By.cssSelector("[data-testid='exit-reason-" + reason + "'] label")));
    browser.click(browser.waitClickable(EXIT_SEND));
  }

  @Then("the player is back on the simulations list")
  public void thePlayerIsBackOnTheSimulationsList() {
    new WebDriverWait(browser.driver(), TIMEOUT).until(driver -> "/app/simulations".equals(browser.currentPath()));
    assertThat(browser.isPresent(EXIT_SURVEY)).isFalse();
  }

  @Then("the first coupon is offered for {int} SafeCoins")
  public void theFirstCouponIsOfferedFor(int price) {
    // The coupon list is reloaded when the page opens, so wait for the price of the player's variant.
    new WebDriverWait(browser.driver(), TIMEOUT).until(driver -> {
      WebElement card = firstCouponCard();
      return card != null && priceOf(card) == price;
    });
    assertThat(priceOf(firstCouponCard())).isEqualTo(price);
  }

  @When("the player redeems the first coupon")
  public void thePlayerRedeemsTheFirstCoupon() {
    WebElement card = firstCouponCard();
    journey.balanceBeforeRedeeming(balance());
    browser.click(card.findElement(By.cssSelector("button")));
  }

  @Then("the first coupon cannot be redeemed")
  public void theFirstCouponCannotBeRedeemed() {
    assertThat(firstCouponCard().findElement(By.cssSelector("button")).isEnabled()).isFalse();
  }

  @Then("the balance drops by {int} SafeCoins")
  public void theBalanceDropsBy(int price) {
    int expected = journey.balanceBeforeRedeeming() - price;
    new WebDriverWait(browser.driver(), TIMEOUT).until(driver -> balance() == expected);
    assertThat(balance()).isEqualTo(expected);
  }

  @When("the administrator opens the experiments panel")
  public void theAdministratorOpensTheExperimentsPanel() {
    browser.open("/app/admin/experiments");
    browser.waitVisible(EXPERIMENTS_PANEL);
  }

  @Then("the panel lists the {string} experiment with its variants")
  public void thePanelListsTheExperiment(String experiment) {
    WebElement card = browser.waitVisible(By.cssSelector("[data-testid='experiment-" + experiment + "']"));
    assertThat(card.findElements(By.cssSelector(".variant-row"))).hasSizeGreaterThanOrEqualTo(2);
  }

  @Then("the panel shows no results of the experiments")
  public void thePanelShowsNoResults() {
    assertThat(browser.waitVisible(EXPERIMENTS_PANEL).getText().toLowerCase()).doesNotContain("p-value", "conversion");
  }

  private WebElement firstCouponCard() {
    for (WebElement card : browser.driver().findElements(SimulationPages.COUPON_CARD)) {
      if (card.findElement(SimulationPages.COUPON_TITLE).getText().startsWith(FIRST_COUPON_TITLE)) {
        return card;
      }
    }
    return null;
  }

  private int priceOf(WebElement card) {
    return Integer.parseInt(card.findElement(SimulationPages.COUPON_COST).getText().replaceAll("\\D", ""));
  }

  private int balance() {
    return Integer.parseInt(browser.waitVisible(CatalogPages.COINS_BADGE).getText().split(" ")[0].replaceAll("\\D", ""));
  }
}
