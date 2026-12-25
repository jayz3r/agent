/**
 * End-to-end API check against a RUNNING server. It WRITES data, so point it at a
 * disposable database (e.g. after `pnpm db:seed --reset`), never at real data.
 *
 *   BASE_URL=http://localhost:3000 SMOKE_PASSWORD=<seed password> pnpm smoke
 */
const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const PASSWORD = process.env.SMOKE_PASSWORD ?? '';
if (!PASSWORD) throw new Error('Set SMOKE_PASSWORD to the password given to the demo users (SEED_PASSWORD).');

let failed = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
  if (!ok) failed++;
  console.log(`${ok ? '  PASS' : '  FAIL'}  ${name}${!ok && detail !== undefined ? `\n        -> ${JSON.stringify(detail)}` : ''}`);
};
const near = (a: number, b: number) => Math.abs(a - b) < 0.005;

class Client {
  private cookie = '';
  async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const res = await fetch(BASE + path, {
      method,
      redirect: 'manual',
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(this.cookie ? { Cookie: this.cookie } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie();
    const session = set.find((c) => c.startsWith('erp_session='));
    if (session) this.cookie = session.split(';')[0];
    const data = (await res.json().catch(() => null)) as any;
    return { status: res.status, data, setCookie: session ?? '' };
  }
  login = (email: string, password = PASSWORD) => this.call('POST', '/api/auth/login', { email, password });
  state = async () => (await this.call('GET', '/api/state')).data;
}

async function main() {
  const admin = new Client();
  const acc = new Client();
  const mgr = new Client();

  console.log('\nAuth');
  check('state without a session -> 401', (await new Client().call('GET', '/api/state')).status === 401);
  const bad = await new Client().login('buh@agent-edu.kg', 'wrong-password');
  check('wrong password -> 401', bad.status === 401, bad.data);
  const ok = await acc.login('buh@agent-edu.kg');
  check('login ok', ok.status === 200, ok.data);
  check('cookie is HttpOnly + SameSite=Lax', /HttpOnly/i.test(ok.setCookie) && /SameSite=Lax/i.test(ok.setCookie), ok.setCookie);
  check('admin login ok', (await admin.login('admin@agent-edu.kg')).status === 200);
  check('manager login ok', (await mgr.login('manager@agent-edu.kg')).status === 200);

  console.log('\nSeed numbers (same as the original prototype)');
  let s = await acc.state();
  check('receivable 66 576', near(s.summary.receivable, 66576), s.summary.receivable);
  check('payable to principal 18 480.87 RUB', near(s.summary.payableRub, 18480.87), s.summary.payableRub);
  check('revenue 21 644', near(s.summary.revenueKgs, 21644), s.summary.revenueKgs);
  check('tax due 865.76', near(s.summary.taxDue, 865.76), s.summary.taxDue);
  check('total expenses 67 733.26', near(s.summary.totalExpenses, 67733.26), s.summary.totalExpenses);
  check('net profit -46 089.26', near(s.summary.netProfit, -46089.26), s.summary.netProfit);
  check('salary: net total 51 664', near(s.summary.payroll.net, 51664), s.summary.payroll.net);
  const kgsBank = s.accounts.find((a: any) => a.name.includes('Основной'));
  const cashDesk = s.accounts.find((a: any) => a.name.includes('Касса'));
  const stu3 = s.students.find((x: any) => x.name.includes('Смирнов'));
  check('employee salary details come from the server', near(s.employees.find((e: any) => e.isPensioner).details.net, 23249), s.employees);

  console.log('\nOperations');
  const ledgerBefore = s.ledger.length;
  let r = await acc.call('POST', `/api/students/${stu3.id}/payments`, { kgs: 10000, accountId: kgsBank.id });
  check('accept payment 10 000', r.status === 200, r.data);
  s = await acc.state();
  check('receivable fell to 56 576', near(s.summary.receivable, 56576), s.summary.receivable);
  check('bank balance +10 000', near(s.accounts.find((a: any) => a.id === kgsBank.id).balance, 145000 + 10000));
  check('ledger got 1 entry', s.ledger.length === ledgerBefore + 1);
  r = await acc.call('POST', `/api/students/${stu3.id}/payments`, { kgs: 99999, accountId: kgsBank.id });
  check('overpaying a debt -> 422', r.status === 422, r.data);

  r = await acc.call('POST', '/api/principal', { kind: 'send_to_principal', rub: 5000, allocations: [{ studentId: stu3.id, rub: 5000 }], rate: 1.0822, accountId: kgsBank.id });
  check('send 5 000 RUB to principal', r.status === 200, r.data);
  r = await acc.call('POST', '/api/principal', { kind: 'receive_reward', rub: 5000, allocations: [{ studentId: stu3.id, rub: 5000 }], rate: 1.0822, accountId: kgsBank.id });
  check('receive reward 5 000 RUB', r.status === 200, r.data);
  s = await acc.state();
  check('tax accrued 1 082.20', near(s.summary.taxAccrued, 1082.2), s.summary.taxAccrued);
  check('bank balance back to 155 000 (+10 000 -5 411 +5 411)', near(s.accounts.find((a: any) => a.id === kgsBank.id).balance, 155000), s.accounts);
  r = await acc.call('POST', '/api/taxes/pay', { accountId: kgsBank.id });
  check('pay tax', r.status === 200 && near(r.data.paid, 1082.2), r.data);
  s = await acc.state();
  check('tax due is 0', near(s.summary.taxDue, 0), s.summary.taxDue);
  check('bank balance 153 917.80', near(s.accounts.find((a: any) => a.id === kgsBank.id).balance, 153917.8));
  r = await acc.call('POST', '/api/taxes/pay', { accountId: kgsBank.id });
  check('paying again -> 422 (nothing due)', r.status === 422, r.data);
  r = await acc.call('POST', '/api/expenses', { category: 'Банковская комиссия', desc: 'x', amount: 5_000_000, accountId: kgsBank.id });
  check('expense bigger than balance -> 422', r.status === 422, r.data);

  console.log('\nRaces (parallel requests)');
  const cashBefore = s.accounts.find((a: any) => a.id === cashDesk.id).balance; // 18 500
  const expenses = await Promise.all(
    Array.from({ length: 25 }, (_, i) =>
      acc.call('POST', '/api/expenses', { category: 'Банковская комиссия', desc: `race ${i}`, amount: 1000, accountId: cashDesk.id }),
    ),
  );
  const okCount = expenses.filter((e) => e.status === 200).length;
  s = await acc.state();
  const cashAfter = s.accounts.find((a: any) => a.id === cashDesk.id).balance;
  check(`25 parallel 1 000 expenses on ${cashBefore}: exactly ${Math.floor(cashBefore / 1000)} succeed`, okCount === Math.floor(cashBefore / 1000), { okCount });
  check('cash balance never negative', cashAfter >= 0 && near(cashAfter, cashBefore - okCount * 1000), cashAfter);

  // new reward -> new tax; then 6 parallel tax payments must pay it exactly once
  await acc.call('POST', '/api/principal', { kind: 'receive_reward', rub: 1000, allocations: [{ studentId: stu3.id, rub: 1000 }], rate: 1.0822, accountId: kgsBank.id });
  const taxes = await Promise.all(Array.from({ length: 6 }, () => acc.call('POST', '/api/taxes/pay', { accountId: kgsBank.id })));
  check('6 parallel tax payments: exactly 1 succeeds', taxes.filter((t) => t.status === 200).length === 1, taxes.map((t) => t.status));

  const debtLeft = stu3.kgsCost - 10000; // 33 288
  const pays = await Promise.all(Array.from({ length: 5 }, () => acc.call('POST', `/api/students/${stu3.id}/payments`, { kgs: 20000, accountId: kgsBank.id })));
  check(`5 parallel 20 000 payments on a ${debtLeft} debt: exactly 1 succeeds`, pays.filter((p) => p.status === 200).length === 1, pays.map((p) => p.status));
  s = await acc.state();
  const paidStu3 = s.payments.filter((p: any) => p.studentId === stu3.id).reduce((a: number, p: any) => a + p.kgs, 0);
  check('student never overpaid', paidStu3 <= stu3.kgsCost + 0.001, paidStu3);

  console.log('\nRoles and permissions');
  const m = await mgr.state();
  check('manager gets no principal / ledger / payroll / audit data', m.principalTransactions.length === 0 && m.ledger.length === 0 && m.employees.length === 0 && m.auditTrail.length === 0, Object.keys(m));
  check('manager still gets dashboard totals', m.summary.revenueKgs > 0);
  check('manager has students', m.students.length > 0);
  r = await mgr.call('POST', '/api/expenses', { category: 'Банковская комиссия', desc: 'hack', amount: 1, accountId: kgsBank.id });
  check('manager adding an expense -> 403', r.status === 403, r.data);
  r = await mgr.call('POST', '/api/taxes/pay', { accountId: kgsBank.id });
  check('manager paying tax -> 403', r.status === 403, r.data);
  r = await mgr.call('DELETE', `/api/students/${stu3.id}`);
  check('manager deleting a student -> 403', r.status === 403, r.data);
  r = await acc.call('DELETE', `/api/students/${stu3.id}`);
  check('accountant deleting a student -> 403', r.status === 403, r.data);
  s = await admin.state();
  check('refused deletes are in the audit log', s.auditTrail.filter((a: any) => a.action === 'REJECTED_DELETE').length >= 2);
  r = await admin.call('DELETE', `/api/students/${stu3.id}`);
  check('admin cannot delete a student that has payments -> 409', r.status === 409, r.data);
  const meId = s.me.id;
  r = await admin.call('DELETE', `/api/users/${meId}`);
  check('admin deleting themselves -> 422', r.status === 422, r.data);

  const perms = JSON.parse(JSON.stringify(s.permissions));
  perms.director.deleteOp = true;
  perms.director.userManage = true;
  perms.admin.audit = false;
  perms.manager.principal = true;
  r = await admin.call('PUT', '/api/permissions', perms);
  check('save permissions', r.status === 200, r.data);
  s = await admin.state();
  check('director.deleteOp / userManage forced to false', !s.permissions.director.deleteOp && !s.permissions.director.userManage);
  check('admin keeps every permission', s.permissions.admin.audit === true);
  check('manager.principal now saved as allowed', s.permissions.manager.principal === true);
  r = await acc.call('PUT', '/api/permissions', perms);
  check('accountant changing permissions -> 403', r.status === 403, r.data);
  const m2 = await mgr.state();
  check('manager now receives principal data', m2.principalTransactions.length > 0);
  perms.manager.principal = false;
  await admin.call('PUT', '/api/permissions', perms);

  console.log('\nValidation and CSRF');
  r = await acc.call('POST', '/api/students', { name: '', rubCost: -5 });
  check('bad body -> 400 with a readable message', r.status === 400 && typeof r.data.error === 'string', r.data);
  r = await acc.call('POST', '/api/students', 'not-an-object');
  check('garbage body -> 400', r.status === 400, r.data);
  r = await acc.call('POST', '/api/expenses', { category: 'Банковская комиссия', desc: 'x', amount: 1, accountId: 'nope' });
  check('bad uuid -> 400', r.status === 400, r.data);
  r = await acc.call('DELETE', '/api/students/not-a-uuid');
  check('bad id in URL -> 400', r.status === 400 || r.status === 403, r.status);
  r = await acc.call('POST', '/api/expenses', { category: 'Банковская комиссия', desc: 'csrf', amount: 1, accountId: kgsBank.id }, { Origin: 'http://evil.example' });
  check('request from a foreign Origin -> 403', r.status === 403, r.data);
  r = await acc.call('POST', '/api/expenses', { category: 'Банковская комиссия', desc: 'same-origin', amount: 1, accountId: kgsBank.id }, { Origin: BASE });
  check('request from the same Origin passes', r.status === 200, r.data);

  console.log('\nUsers and passwords');
  r = await admin.call('POST', '/api/users', { name: 'Тест Тестов', email: 'Test@Agent-Edu.kg', role: 'manager', password: 'short' });
  check('weak password -> 400', r.status === 400, r.data);
  r = await admin.call('POST', '/api/users', { name: 'Тест Тестов', email: 'Test@Agent-Edu.kg', role: 'manager', password: 'long-enough-1' });
  check('create user', r.status === 200, r.data);
  r = await admin.call('POST', '/api/users', { name: 'Дубль', email: 'test@agent-edu.kg', role: 'manager', password: 'long-enough-1' });
  check('duplicate email (case-insensitive) -> 409', r.status === 409, r.data);
  r = await acc.call('POST', '/api/users', { name: 'X', email: 'x@y.kg', role: 'manager', password: 'long-enough-1' });
  check('accountant creating a user -> 403', r.status === 403, r.data);
  const fresh = new Client();
  check('new user can log in (email normalised)', (await fresh.login('test@agent-edu.kg', 'long-enough-1')).status === 200);
  r = await fresh.call('PUT', '/api/auth/password', { current: 'wrong', next: 'another-pass-2' });
  check('wrong current password -> 403', r.status === 403, r.data);
  r = await fresh.call('PUT', '/api/auth/password', { current: 'long-enough-1', next: 'another-pass-2' });
  check('change password', r.status === 200, r.data);
  check('same browser stays signed in', (await fresh.call('GET', '/api/state')).status === 200);
  check('old password no longer works', (await new Client().login('test@agent-edu.kg', 'long-enough-1')).status === 401);
  check('new password works', (await new Client().login('test@agent-edu.kg', 'another-pass-2')).status === 200);
  s = await admin.state();
  const testUser = s.users.find((u: any) => u.email === 'test@agent-edu.kg');
  r = await admin.call('DELETE', `/api/users/${testUser.id}`);
  check('admin deletes the user', r.status === 200, r.data);
  check('deleted user\'s session stops working', (await fresh.call('GET', '/api/state')).status === 401);

  console.log('\nLogout and brute force');
  r = await mgr.call('POST', '/api/auth/logout');
  check('logout', r.status === 200);
  check('state after logout -> 401', (await mgr.call('GET', '/api/state')).status === 401);
  const victim = new Client();
  const codes: number[] = [];
  for (let i = 0; i < 7; i++) codes.push((await victim.login('director@agent-edu.kg', `wrong-${i}`)).status);
  check('6th+ failed attempt -> 429', codes[5] === 429 && codes[6] === 429, codes);
  check('even the right password is refused while locked', (await victim.login('director@agent-edu.kg')).status === 429);

  console.log(failed ? `\n${failed} CHECK(S) FAILED` : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
