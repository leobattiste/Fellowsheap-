import {test, expect} from "@playwright/test";

for (const weekly of [false,true]) {
  test(weekly ? "weekly booking and cancellation" : "booking completion and review", async ({page})=>{
    await page.route(/^https:/, route => route.abort());
    await page.clock.setFixedTime(new Date("2027-01-02T12:00:00Z")); // Saturday morning in Orlando
    await page.goto("/sign-in?mode=up");
    await page.locator('input[type=email]').fill("runner@example.com");
    await page.getByPlaceholder("At least 8 characters").fill("preview-password");
    await page.getByRole("button",{name:"Sign up",exact:true}).click();
    await expect(page).toHaveURL(/profile\/account/);
    await page.goto("/partners");
    await page.getByRole("link",{name:/Nancy Jose/}).click();
    await page.getByRole("button",{name:"Book",exact:true}).click();
    await page.getByRole("combobox",{name:"Workout",exact:true}).selectOption("Running");
    await page.getByLabel("Where to meet").fill("Public park entrance");
    if (weekly) await page.getByText("Every week",{exact:true}).click();
    await page.getByRole("button",{name:"Request to book"}).click();
    await page.getByRole("button",{name:/^Pay \$/}).click();
    await expect(page.getByText("Paid and confirmed")).toBeVisible();
    if (weekly) {
      page.once("dialog",d=>d.accept());
      await page.getByRole("button",{name:"Stop weekly"}).click();
      await page.getByRole("button",{name:"Cancel and refund"}).click();
      await page.getByRole("tab",{name:"Past"}).click();
      await expect(page.getByText("Refunded",{exact:true})).toBeVisible();
    } else {
      await page.clock.setFixedTime(new Date("2027-01-03T12:00:00Z"));
      await page.reload();
      await page.getByRole("button",{name:"Mark complete"}).click();
      await page.getByRole("tab",{name:"Past"}).click();
      await page.getByRole("button",{name:"Leave a review"}).click();
      await page.getByLabel("Review",{exact:true}).fill("On time and great company.");
      await page.getByRole("button",{name:"Post review"}).click();
      await expect(page.getByRole("button",{name:"Leave a review"})).toHaveCount(0);
    }
  });
}
