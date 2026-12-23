import assert from "node:assert/strict";
export async function checkInterview(page){
 await page.locator('[data-cmd="voice-open"]:visible').first().click();
 await page.locator(".recorder-overlay").waitFor();
 assert.equal(await page.locator('[data-recording="advanced"]').count(),0);
 assert.equal(await page.locator("[data-recording-consent]").isChecked(),false);
 await page.locator('[data-recording="close"]').click();
 await page.locator(".recorder-overlay").waitFor({state:"detached"});
}
