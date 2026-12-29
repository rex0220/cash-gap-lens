/* oxlint-disable */
// write-engine.mjs が作ったもの。手で直さない
var engine = (function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	// ../../src/engine/frozen.ts
	/** 中の配列とオブジェクトまで凍結して、同じ値を返す（ENG-03）。凍結済みの所は、中まで凍結してあるとみなして飛ばす */
	function frozen(value) {
		if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
			Object.freeze(value);
			for (const inner of Object.values(value)) frozen(inner);
		}
		return value;
	}
	// ../../src/engine/conditions.ts
	/** 金額のきざみ（円） */
	const YEN_STEP = 1e4;
	const FIRST_SALES = 1e6;
	/** 変えられる値の範囲（DEF-01）。原価が 100% に届かないので、毎月の利益はいつもプラスになる（DEF-02） */
	const CONDITION_RANGES = frozen({
		capital: {
			min: 0,
			max: 1e7,
			step: YEN_STEP
		},
		growth: {
			min: 0,
			max: 5e5,
			step: YEN_STEP
		},
		costRate: {
			min: 50,
			max: 95,
			step: 1
		},
		receiptLag: {
			min: 0,
			max: 2,
			step: 1
		},
		paymentLag: {
			min: 0,
			max: 1,
			step: 1
		},
		advanceRate: {
			min: 0,
			max: 50,
			step: 10
		},
		loan: {
			amount: {
				min: YEN_STEP,
				max: 3e6,
				step: YEN_STEP
			},
			borrowMonth: {
				min: 1,
				max: 35,
				step: 1
			},
			repayMonth: {
				min: 2,
				max: 36,
				step: 1
			}
		}
	});
	/** 標準の値（DEF-01） */
	const STANDARD = frozen({
		capital: 2e6,
		firstSales: FIRST_SALES,
		growth: 0,
		costRate: 80,
		receiptLag: 2,
		paymentLag: 0,
		advanceRate: 0,
		loan: null
	});
	const within = ({ min, max, step }) => (value) => {
		if (!(value >= min && value <= max)) return "range";
		return value % step === 0 ? null : "step";
	};
	/** 項目の並びは、`Conditions` と `Loan` の型と同じにする（知らせの順になる） */
	const NUMBERS = {
		capital: within(CONDITION_RANGES.capital),
		firstSales: (value) => value === FIRST_SALES ? null : "fixed",
		growth: within(CONDITION_RANGES.growth),
		costRate: within(CONDITION_RANGES.costRate),
		receiptLag: within(CONDITION_RANGES.receiptLag),
		paymentLag: within(CONDITION_RANGES.paymentLag),
		advanceRate: within(CONDITION_RANGES.advanceRate)
	};
	const LOAN = {
		amount: within(CONDITION_RANGES.loan.amount),
		borrowMonth: within(CONDITION_RANGES.loan.borrowMonth),
		repayMonth: within(CONDITION_RANGES.loan.repayMonth)
	};
	const isFields = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
	/** `loan.amount` という名前の項目と、`loan` の中の `amount` を区別する */
	const pathOf = (parent, key) => {
		if (!/^\w+$/.test(key)) return `${parent}[${JSON.stringify(key)}]`;
		return parent === "" ? key : `${parent}.${key}`;
	};
	const unknownKeys = (fields, parent, known) => Object.keys(fields).filter((key) => !known.includes(key)).map((key) => ({
		where: pathOf(parent, key),
		kind: "unknown"
	}));
	function checkNumbers(fields, parent, checks) {
		const values = {};
		const faults = [];
		for (const key of Object.keys(checks)) {
			let kind;
			if (!Object.hasOwn(fields, key)) kind = "missing";
			else {
				const value = fields[key];
				if (typeof value === "number") {
					kind = checks[key](value);
					if (kind === null) values[key] = value + 0;
				} else kind = "type";
			}
			if (kind !== null) faults.push({
				where: pathOf(parent, key),
				kind
			});
		}
		return {
			values,
			faults
		};
	}
	function checkLoan(fields) {
		const failed = (kind) => ({
			loan: null,
			faults: [{
				where: "loan",
				kind
			}],
			unknown: []
		});
		if (!Object.hasOwn(fields, "loan")) return failed("missing");
		const { loan } = fields;
		if (loan === null) return {
			loan: null,
			faults: [],
			unknown: []
		};
		if (!isFields(loan)) return failed("type");
		const { values, faults } = checkNumbers(loan, "loan", LOAN);
		const { borrowMonth, repayMonth } = values;
		return {
			loan: values,
			faults: borrowMonth !== void 0 && repayMonth !== void 0 && repayMonth <= borrowMonth ? [...faults, {
				where: "loan.repayMonth",
				kind: "order"
			}] : faults,
			unknown: unknownKeys(loan, "loan", Object.keys(LOAN))
		};
	}
	/** 信用しない値を検査する（DEF-01）。誤りは、まとめて返す。返す条件は写しで、渡した値を後で書き換えても変わらない */
	function parseConditions(value) {
		if (!isFields(value)) return frozen({
			ok: false,
			diagnostics: [{
				where: "",
				kind: "type"
			}]
		});
		const numbers = checkNumbers(value, "", NUMBERS);
		const { loan, faults, unknown } = checkLoan(value);
		const diagnostics = [
			...numbers.faults,
			...faults,
			...unknownKeys(value, "", [...Object.keys(NUMBERS), "loan"]),
			...unknown
		];
		if (diagnostics.length > 0) return frozen({
			ok: false,
			diagnostics
		});
		return frozen({
			ok: true,
			conditions: {
				...numbers.values,
				loan
			}
		});
	}
	// ../../src/engine/ledger.ts
	/** 勘定科目ごとの、残高が増える側 */
	const INCREASES_ON = {
		/** 現金 */
		cash: "debit",
		/** 売掛金。納品したが、まだ入金されていない売上 */
		receivable: "debit",
		/** 売上原価 */
		costOfSales: "debit",
		/** 買掛金。受け取ったが、まだ払っていない代金 */
		payable: "credit",
		/** 前受金。納品の前に受け取った代金 */
		advances: "credit",
		/** 借入金 */
		loan: "credit",
		/** 資本金（元手）。初めの元手と、足した元手 */
		capital: "credit",
		/** 売上 */
		sales: "credit"
	};
	const NO_BALANCES = frozen({
		cash: 0,
		receivable: 0,
		costOfSales: 0,
		payable: 0,
		advances: 0,
		loan: 0,
		capital: 0,
		sales: 0
	});
	const transfer = (debit, credit) => (amount) => frozen({
		debit: [{
			account: debit,
			amount
		}],
		credit: [{
			account: credit,
			amount
		}]
	});
	/** 借方と貸方が 1 行ずつの取引の仕訳（ACC-01）。名前は、記録の種類（`kind`）と同じ */
	const ENTRIES = {
		start: transfer("cash", "capital"),
		advance: transfer("cash", "advances"),
		receive: transfer("cash", "receivable"),
		borrow: transfer("cash", "loan"),
		"pay-cost": transfer("payable", "cash"),
		repay: transfer("loan", "cash"),
		"top-up": transfer("cash", "capital")
	};
	/** 納品の仕訳。売上と原価を一緒に計上し、前金の分は前受金から、残りは売掛金にする（ACC-01、AD-14） */
	function deliverEntry({ sales, cost, advance }) {
		return frozen({
			debit: [
				...advance === 0 ? [] : [{
					account: "advances",
					amount: advance
				}],
				{
					account: "receivable",
					amount: sales - advance
				},
				{
					account: "costOfSales",
					amount: cost
				}
			],
			credit: [{
				account: "sales",
				amount: sales
			}, {
				account: "payable",
				amount: cost
			}]
		});
	}
	const totalOf = (lines) => lines.reduce((sum, { amount }) => sum + amount, 0);
	/**
	* 仕訳を残高に移し、新しい残高を返す。元の残高は変えない（ENG-03）。
	* 成り立たない仕訳は、プログラムの誤りなので例外にする。支払えるかどうかは、呼ぶ側が先に調べる（BIZ-05）。
	*/
	function post(balances, entry) {
		const lines = [...entry.debit, ...entry.credit];
		if (lines.length === 0) throw new Error("仕訳に行がありません。");
		for (const { account, amount } of lines) if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error(`仕訳の額が、1 円以上の整数ではありません: ${account} ${amount}`);
		const [debit, credit] = [totalOf(entry.debit), totalOf(entry.credit)];
		if (debit !== credit) throw new Error(`借方 ${debit} と貸方 ${credit} が合いません。`);
		const next = { ...balances };
		for (const side of ["debit", "credit"]) for (const { account, amount } of entry[side]) next[account] += INCREASES_ON[account] === side ? amount : -amount;
		for (const [account, balance] of Object.entries(next)) if (!Number.isSafeInteger(balance) || balance < 0) throw new Error(`残高が、0 円以上の整数ではありません: ${account} ${balance}`);
		return frozen(next);
	}
	// ../../src/engine/run.ts
	/** 会社が動く月の数（ENG-04） */
	const MONTHS = 36;
	/** 1 か月の取引の順（BIZ-01）。入金を先、支払いを後にする（BIZ-02）。順は結末を左右するので、変えるときは要件から直す */
	const MONTH_ORDER = frozen([
		"order",
		"advance",
		"deliver",
		"receive",
		"borrow",
		"pay-cost",
		"repay"
	]);
	/** 取引の順を渡して動かす。違う順を渡すのは、順が結末を左右することを確かめるテストだけ（AD-12） */
	function runInOrder(conditions, order) {
		const { capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate, loan } = conditions;
		const records = [];
		let state = {
			balances: NO_BALANCES,
			receivables: [],
			payables: [],
			topUps: 0
		};
		const record = (month, { kind, amount, deal = null, entry = null, shortage = null, changes }) => {
			state = {
				...state,
				...changes,
				balances: entry === null ? state.balances : post(state.balances, entry)
			};
			records.push({
				position: records.length,
				month,
				kind,
				amount,
				deal,
				entry,
				shortage,
				state
			});
		};
		/** 現金が足りなければ、払わずに不足を記録し、足りない分を元手に足してから払う（BIZ-05・BIZ-06） */
		const pay = (month, kind, { amount, deal = null, changes }) => {
			const { cash } = state.balances;
			if (amount > cash) {
				const short = amount - cash;
				record(month, {
					kind: "shortage",
					amount: short,
					deal,
					shortage: {
						payment: kind,
						due: amount,
						cash,
						short
					}
				});
				record(month, {
					kind: "top-up",
					amount: short,
					entry: ENTRIES["top-up"](short),
					changes: { topUps: state.topUps + short }
				});
			}
			record(month, {
				kind,
				amount,
				deal,
				entry: ENTRIES[kind](amount),
				changes
			});
		};
		const transact = (month, kind) => {
			const sales = firstSales + growth * (month - 1);
			const cost = sales * costRate / 100;
			const advance = sales * advanceRate / 100;
			switch (kind) {
				case "order":
					record(month, {
						kind,
						amount: sales,
						deal: month
					});
					break;
				case "advance":
					if (advance > 0) record(month, {
						kind,
						amount: advance,
						deal: month,
						entry: ENTRIES.advance(advance)
					});
					break;
				case "deliver":
					record(month, {
						kind,
						amount: sales,
						deal: month,
						entry: deliverEntry({
							sales,
							cost,
							advance
						}),
						changes: {
							receivables: [...state.receivables, {
								deal: month,
								amount: sales - advance
							}],
							payables: [...state.payables, {
								deal: month,
								amount: cost
							}]
						}
					});
					break;
				case "receive": {
					const { found, rest } = take(state.receivables, month - receiptLag);
					if (found) record(month, {
						kind,
						...found,
						entry: ENTRIES.receive(found.amount),
						changes: { receivables: rest }
					});
					break;
				}
				case "borrow":
					if (loan?.borrowMonth === month) record(month, {
						kind,
						amount: loan.amount,
						entry: ENTRIES.borrow(loan.amount)
					});
					break;
				case "pay-cost": {
					const { found, rest } = take(state.payables, month - paymentLag);
					if (found) pay(month, kind, {
						...found,
						changes: { payables: rest }
					});
					break;
				}
				case "repay": if (loan?.repayMonth === month) pay(month, kind, { amount: loan.amount });
			}
		};
		record(0, {
			kind: "start",
			amount: capital,
			entry: capital === 0 ? null : ENTRIES.start(capital)
		});
		for (let month = 1; month <= MONTHS; month += 1) for (const kind of order) transact(month, kind);
		const firstShortage = records.find(({ kind }) => kind === "shortage")?.position ?? null;
		return frozen({
			conditions: {
				...conditions,
				loan: loan && { ...loan }
			},
			records,
			firstShortage
		});
	}
	/** その月の注文の分と、残り */
	function take(lots, deal) {
		return {
			found: lots.find((lot) => lot.deal === deal),
			rest: lots.filter((lot) => lot.deal !== deal)
		};
	}
	/** 条件から、36 か月ぶんの記録を作る。条件は `parseConditions` を通したもの。調べ直さないので、通していない値の結果は保証しない（設計書 3.7） */
	const createRun = (conditions) => runInOrder(conditions, MONTH_ORDER);
	// ../../src/engine/statements.ts
	const profitOf = ({ sales, costOfSales }) => sales - costOfSales;
	function recordAt({ records }, position) {
		const record = records[position];
		if (!record) throw new RangeError(`その番号の記録はありません: ${position}`);
		return record;
	}
	const profitAndLoss = (from, to) => ({
		sales: to.sales - from.sales,
		costOfSales: to.costOfSales - from.costOfSales,
		profit: profitOf(to) - profitOf(from)
	});
	function balanceSheet(balances) {
		const { cash, receivable, payable, advances, loan, capital } = balances;
		const profit = profitOf(balances);
		return {
			assets: {
				cash,
				receivable,
				total: cash + receivable
			},
			liabilities: {
				payable,
				advances,
				loan,
				total: payable + advances + loan
			},
			equity: {
				capital,
				profit,
				total: capital + profit
			}
		};
	}
	/** `from` 番目から `to` 番目までの記録で、現金がどう動いたか */
	function cashFlow({ records }, from, to) {
		const cashAfter = (position) => records[position]?.state.balances.cash ?? 0;
		const changeBy = (...kinds) => records.slice(from, to + 1).reduce((sum, { kind, position }) => kinds.includes(kind) ? sum + cashAfter(position) - cashAfter(position - 1) : sum, 0);
		const [advances, receipts, costPayments] = [
			changeBy("advance"),
			changeBy("receive"),
			changeBy("pay-cost")
		];
		const [capital, borrowed, repaid] = [
			changeBy("start", "top-up"),
			changeBy("borrow"),
			changeBy("repay")
		];
		return {
			opening: cashAfter(from - 1),
			operating: {
				advances,
				receipts,
				costPayments,
				total: advances + receipts + costPayments
			},
			financing: {
				capital,
				borrowed,
				repaid,
				total: capital + borrowed + repaid
			},
			closing: cashAfter(to)
		};
	}
	/** その記録の後の、3 つの表（ACC-03） */
	function statementsAt(run, position) {
		const { month, state } = recordAt(run, position);
		const firstOfMonth = run.records.findIndex((record) => record.month === month);
		const beforeMonth = run.records[firstOfMonth - 1]?.state.balances ?? NO_BALANCES;
		return frozen({
			profitAndLoss: {
				month: profitAndLoss(beforeMonth, state.balances),
				total: profitAndLoss(NO_BALANCES, state.balances)
			},
			balanceSheet: balanceSheet(state.balances),
			cashFlow: {
				month: cashFlow(run, firstOfMonth, position),
				total: cashFlow(run, 0, position)
			}
		});
	}
	function gapOf({ balances }) {
		const { cash, receivable, payable, advances, loan, capital } = balances;
		const capitalAndProfit = capital + profitOf(balances);
		return frozen({
			capitalAndProfit,
			cash,
			gap: capitalAndProfit - cash,
			receivable,
			payable,
			advances,
			loan
		});
	}
	/** 毎月の最後の記録。36 件 */
	function monthEndsOf({ records }) {
		return frozen(records.filter(({ month, position }) => month > 0 && records[position + 1]?.month !== month).map(({ month, position, state: { balances } }) => ({
			month,
			position,
			cash: balances.cash,
			profit: profitOf(balances),
			receivable: balances.receivable
		})));
	}
	/** 足さなければ、どこで止まり、それまでの現金がどこまで減ったか */
	function outcomeOf(run) {
		const shortage = run.firstShortage === null ? null : recordAt(run, run.firstShortage);
		const ends = monthEndsOf(run).filter(({ month }) => shortage === null || month < shortage.month);
		if (ends.length === 0) return frozen({
			shortage,
			lowestCash: null
		});
		const amount = Math.min(...ends.map(({ cash }) => cash));
		return frozen({
			shortage,
			lowestCash: {
				amount,
				months: ends.filter(({ cash }) => cash === amount).map(({ month }) => month)
			}
		});
	}
	/** その月の納品の記録の番号。まだ入金されていない売上から、原因の納品へ移るときに使う（ACC-04、STP-04） */
	function deliveryOf({ records }, deal) {
		const delivery = records.find((record) => record.kind === "deliver" && record.deal === deal);
		if (!delivery) throw new RangeError(`その月の納品はありません: ${deal}`);
		return delivery.position;
	}
	// ../../src/engine/session.ts
	const opened = (run, before) => frozen({
		run,
		before,
		position: 0,
		reached: 0
	});
	const refused = (reason) => frozen({
		ok: false,
		reason
	});
	const movedTo = (session, position) => frozen({
		ok: true,
		session: {
			...session,
			position,
			reached: Math.max(session.reached, position)
		}
	});
	const isShortage = ({ records }, position) => records[position]?.kind === "shortage";
	/** 「1 か月」の `Step` が止まる所: 始まり、毎月の最後の記録、不足（AD-06） */
	const isStop = (run, position) => isShortage(run, position) || run.records[position]?.month !== run.records[position + 1]?.month;
	/** 始まりの位置で開く。`before` は「前」に入れる条件（EXP-02） */
	const openSession = (conditions, before = null) => opened(createRun(conditions), before && createRun(before));
	/** 進む（STP-01）。初めて着いた不足からは、足すことを選ぶまで進めない（BIZ-06） */
	function step(session, unit) {
		const { run, position, reached } = session;
		if (position === run.records.length - 1) return refused("at-end");
		if (position === reached && isShortage(run, position)) return refused("needs-top-up");
		let next = position + 1;
		if (unit === "month") while (!isStop(run, next)) next += 1;
		return movedTo(session, next);
	}
	/** 不足の所で、足りない分を元手として足す（BIZ-06）。支払いは、その次の `step` でする */
	function topUp(session) {
		return isShortage(session.run, session.position) ? movedTo(session, session.position + 1) : refused("not-short");
	}
	/** 同じ単位で、1 つ前の止まる所へ戻る（STP-02）。来た道は覚えないので、月の途中から「1 か月」進んで戻っても、元の所には着かない（AD-06） */
	function stepBack(session, unit) {
		const { run, position } = session;
		if (position === 0) return refused("at-start");
		let previous = position - 1;
		if (unit === "month") while (!isStop(run, previous)) previous -= 1;
		return movedTo(session, previous);
	}
	/** 初めの不足の直前へ移る。過ぎていれば戻り、まだなら進む（STP-03） */
	function toFirstShortage(session) {
		const { firstShortage } = session.run;
		return firstShortage === null ? refused("no-shortage") : movedTo(session, firstShortage - 1);
	}
	/** 着いたことのある記録へ移る（STP-04・STP-06） */
	function seek(session, position) {
		if (!Number.isInteger(position) || position < 0 || position > session.reached) throw new RangeError(`まだ着いていないか、無い記録です: ${position}`);
		return movedTo(session, position + 0).session;
	}
	/** いまの条件の初めに戻す（STP-07）。「前」は残す */
	const reset = ({ run, before }) => opened(run, before);
	const isSameLoan = (a, b) => a === null || b === null ? a === b : a.amount === b.amount && a.borrowMonth === b.borrowMonth && a.repayMonth === b.repayMonth;
	const isSame = (a, b) => Object.keys(a).every((key) => key === "loan" ? isSameLoan(a.loan, b.loan) : a[key] === b[key]);
	/** 条件を変え、初めの月からやり直す。変える前の結果は「前」として残す（STP-05）。同じ条件なら、何も変えない */
	const changeConditions = (session, conditions) => isSame(session.run.conditions, conditions) ? session : opened(createRun(conditions), session.run);
	// ../../src/engine/limit.ts
	/** ほかの条件はそのままで、伸びだけを変えて調べる。渡された条件の伸びは見ない。元手を足すことはしない */
	function growthLimit(conditions) {
		const { min, max, step } = CONDITION_RANGES.growth;
		for (let growth = min; growth <= max; growth += step) if (createRun({
			...conditions,
			growth
		}).firstShortage !== null) return frozen(growth === min ? { kind: "short-at-zero" } : {
			kind: "limit",
			growth: growth - step
		});
		return frozen({ kind: "none-in-range" });
	}
	// ../../src/samples/index.ts
	/** 書き換えて次の結果を変えられないように、借入まで凍結する（ENG-03）。engine からは型だけを使うので、engine の `frozen` は読み込まない */
	function fixed(experiment) {
		Object.freeze(experiment.conditions.loan);
		Object.freeze(experiment.conditions);
		return Object.freeze(experiment);
	}
	const EXPERIMENTS = Object.freeze([
		{
			id: "flat-1",
			before: null,
			conditions: {
				capital: 2e6,
				firstSales: 1e6,
				growth: 0,
				costRate: 80,
				receiptLag: 2,
				paymentLag: 0,
				advanceRate: 0,
				loan: null
			}
		},
		{
			id: "growing-1",
			before: null,
			conditions: {
				capital: 2e6,
				firstSales: 1e6,
				growth: 3e5,
				costRate: 80,
				receiptLag: 2,
				paymentLag: 0,
				advanceRate: 0,
				loan: null
			}
		},
		{
			id: "limit-1",
			before: null,
			conditions: {
				capital: 2e6,
				firstSales: 1e6,
				growth: 2e5,
				costRate: 80,
				receiptLag: 2,
				paymentLag: 0,
				advanceRate: 0,
				loan: null
			}
		},
		{
			id: "early-receipt-1",
			before: "growing-1",
			conditions: {
				capital: 2e6,
				firstSales: 1e6,
				growth: 3e5,
				costRate: 80,
				receiptLag: 1,
				paymentLag: 0,
				advanceRate: 0,
				loan: null
			}
		},
		{
			id: "advance-1",
			before: "growing-1",
			conditions: {
				capital: 2e6,
				firstSales: 1e6,
				growth: 3e5,
				costRate: 80,
				receiptLag: 2,
				paymentLag: 0,
				advanceRate: 30,
				loan: null
			}
		},
		{
			id: "late-payment-1",
			before: "growing-1",
			conditions: {
				capital: 2e6,
				firstSales: 1e6,
				growth: 3e5,
				costRate: 80,
				receiptLag: 2,
				paymentLag: 1,
				advanceRate: 0,
				loan: null
			}
		},
		{
			id: "loan-1",
			before: "growing-1",
			conditions: {
				capital: 2e6,
				firstSales: 1e6,
				growth: 3e5,
				costRate: 80,
				receiptLag: 2,
				paymentLag: 0,
				advanceRate: 0,
				loan: {
					amount: 1e6,
					borrowMonth: 3,
					repayMonth: 12
				}
			}
		}
	].map(fixed));
	exports.CONDITION_RANGES = CONDITION_RANGES;
	exports.EXPERIMENTS = EXPERIMENTS;
	exports.MONTH_ORDER = MONTH_ORDER;
	exports.STANDARD = STANDARD;
	exports.changeConditions = changeConditions;
	exports.createRun = createRun;
	exports.deliveryOf = deliveryOf;
	exports.gapOf = gapOf;
	exports.growthLimit = growthLimit;
	exports.monthEndsOf = monthEndsOf;
	exports.openSession = openSession;
	exports.outcomeOf = outcomeOf;
	exports.parseConditions = parseConditions;
	exports.reset = reset;
	exports.seek = seek;
	exports.statementsAt = statementsAt;
	exports.step = step;
	exports.stepBack = stepBack;
	exports.toFirstShortage = toFirstShortage;
	exports.topUp = topUp;
	return exports;
})({});
