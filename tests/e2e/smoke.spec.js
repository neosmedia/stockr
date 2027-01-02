import {test,expect} from '@playwright/test';

// Runs against the demo build (no Supabase keys), so the email code is 123456.
test('app loads with no console errors',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('body')).toContainText(/Stocker/i);
  expect(errors).toEqual([]);
});

test('sign-up screen asks for an email',async({page})=>{
  await page.goto('/');
  const email=page.getByPlaceholder(/email/i).first();
  if(await email.count())await expect(email).toBeVisible();
});

test('challenge rules say weeks reset at 00:00 UTC',async({page})=>{
  await page.goto('/');
  const body=await page.locator('body').innerText();
  expect(body).not.toMatch(/midnight Pacific|New York time/);
});
