# Kharcha — Expense tracker in rupees

*Kharcha* means spending in Urdu. Track income and expenses in Pakistani rupees and see where the money goes each month.

**Live:** https://saheriqbaldev-prog.github.io/kharcha-expense-tracker/

![Kharcha](screenshot.png)

## Features

- Add, edit and delete income or expenses with a category, date and note. Deleting has an Undo.
- Monthly summary: balance, income, expenses and how much of your income you kept
- Monthly budget with a progress bar that turns amber near the limit and red when you go over
- Donut chart of spending by category, and a daily spending chart with the average line
- Search, category and type filters. Transactions are grouped by day with a daily total.
- Move between months, and export a month to CSV (opens in Excel)
- "Load sample data" to try it out quickly
- Data is saved in the browser with `localStorage`. Nothing is sent anywhere.

## Tech

Plain HTML, CSS and JavaScript. The charts are SVG drawn by hand, with no chart library. It uses the native `<dialog>` element for the forms.

Made by [Saher Iqbal](https://saheriqbaldev-prog.github.io/).
