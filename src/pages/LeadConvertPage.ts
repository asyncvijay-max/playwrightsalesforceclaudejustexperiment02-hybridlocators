import { Locator, Page, expect } from "@playwright/test";

type Section = "Account" | "Contact" | "Opportunity";

/**
 * The Convert Lead popup and the success screen that replaces it.
 * Role-based locators throughout, except the one XPath for the Opportunity Name input.
 */
export class LeadConvertPage {
  // ---- Locators ----
  readonly dialog: Locator;
  readonly convertButton: Locator;
  readonly opportunityNameInput: Locator;
  readonly successDialog: Locator;
  readonly successHeading: Locator;

  constructor(private readonly page: Page) {
    this.dialog = page.getByRole("dialog", { name: "Convert Lead" });
    this.convertButton = this.dialog.getByRole("button", { name: "Convert", exact: true });
    // An Aura input (light DOM, so XPath works here). Its label ("Opportunity Name*") points to the
    // input through a generated id, so take the first input after the label. CSS can't say "after".
    this.opportunityNameInput = this.dialog.locator(
      'xpath=.//label[starts-with(normalize-space(.), "Opportunity Name")]/following::input[1]',
    );
    // After Convert, Salesforce swaps in a different dialog with its own name.
    this.successDialog = page.getByRole("dialog", { name: "Your lead has been converted" });
    this.successHeading = this.successDialog.getByRole("heading", {
      name: "Your lead has been converted",
    });
  }

  /** A section of the popup (Account, Contact, Opportunity). */
  section(name: Section): Locator {
    return this.dialog.getByRole("group", { name });
  }

  /** The button that expands / collapses a section. */
  sectionToggle(name: Section): Locator {
    return this.section(name).getByRole("button", { name, exact: true });
  }

  /**
   * A new record's link on the success screen. The Account's name is also linked
   * from the Contact and Opportunity cards, so the record's own title link (first) is used.
   */
  recordLink(recordName: string): Locator {
    return this.successDialog.getByRole("link", { name: recordName }).first();
  }

  // ---- Actions ----

  async expectOpen() {
    await expect(this.dialog).toBeVisible();
  }

  /** Only the Account section starts open; the others' fields don't exist until expanded. */
  async expandSection(name: Section) {
    const toggle = this.sectionToggle(name);
    if ((await toggle.getAttribute("aria-expanded")) !== "true") {
      await toggle.click();
    }
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }

  async setOpportunityName(name: string) {
    await this.expandSection("Opportunity");
    await this.opportunityNameInput.fill(name);
  }

  async convert() {
    await this.convertButton.click();
    await expect(this.successHeading).toBeVisible();
  }

  async expectRecordLink(recordName: string) {
    await expect(this.recordLink(recordName)).toBeVisible();
  }
}
