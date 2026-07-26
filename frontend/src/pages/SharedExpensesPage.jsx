import { useMemo, useState } from "react";
import { useSharedExpenses } from "../context/SharedExpenseContext";
import { useCategories } from "../context/CategoryContext";
import { formatCurrency } from "../utils/dashboard";
import "../sharedExpenses.css";

const EMPTY_EXPENSE = {
  categoryId: "",
  totalAmount: "",
  date: new Date().toISOString().slice(0, 10),
  period: "monthly",
};
const EMPTY_MEMBER = { name: "", share: "", paid: false };

export default function SharedExpensesPage() {
  const {
    sharedExpenses,
    loading,
    error,
    addSharedExpense,
    editSharedExpense,
    deleteSharedExpense,
    addMember,
    editMember,
    toggleMemberPaid,
    removeMember,
  } = useSharedExpenses();
  const { categories, loading: categoriesLoading } = useCategories();
  const expenseCategories = categories.filter((category) => category.type === "expense");
  const [expenseForm, setExpenseForm] = useState(EMPTY_EXPENSE);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [memberForm, setMemberForm] = useState(EMPTY_MEMBER);
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [formError, setFormError] = useState("");
  const [memberError, setMemberError] = useState("");
  const [notice, setNotice] = useState("");

  const expenseBeingEdited = sharedExpenses.find(
    (expense) => expense.id === editingExpenseId
  );
  const amountAlreadyPaid = expenseBeingEdited
    ? expenseBeingEdited.members.reduce(
        (sum, member) => sum + (member.paid ? Number(member.share || 0) : 0),
        0
      )
    : 0;

  const totals = useMemo(() => sharedExpenses.reduce((summary, expense) => {
    const paid = expense.members.reduce((sum, member) => sum + (member.paid ? Number(member.share) : 0), 0);
    const assigned = expense.members.reduce((sum, member) => sum + Number(member.share || 0), 0);
    summary.total += Number(expense.totalAmount) || 0;
    summary.paid += paid;
    summary.outstanding += expense.members.reduce((sum, member) => sum + (!member.paid ? Number(member.share) : 0), 0);
    summary.unassigned += Math.max((Number(expense.totalAmount) || 0) - assigned, 0);
    return summary;
  }, { total: 0, paid: 0, outstanding: 0, unassigned: 0 }), [sharedExpenses]);

  function updateExpenseField(field, value) {
    setExpenseForm((current) => ({ ...current, [field]: value }));
    setFormError("");
    setNotice("");
  }

  function resetExpenseForm() {
    setExpenseForm(EMPTY_EXPENSE);
    setEditingExpenseId(null);
    setFormError("");
  }

  async function submitExpense(event) {
    event.preventDefault();
    const amount = Number(expenseForm.totalAmount);
    if (!expenseForm.categoryId) return setFormError("Choose an expense category.");
    if (!Number.isFinite(amount) || amount <= 0) return setFormError("Enter an amount greater than $0.");
    if (editingExpenseId !== null && amount + 0.001 < amountAlreadyPaid) {
      return setFormError(
        `The total cannot be lower than ${formatCurrency(amountAlreadyPaid)}, because that amount has already been paid.`
      );
    }
    if (!expenseForm.date) return setFormError("Choose a date.");
    if (!["weekly", "monthly", "yearly"].includes(expenseForm.period)) {
      return setFormError("Choose a valid expense period.");
    }

    const selectedCategory = expenseCategories.find(
      (category) => category.id === Number(expenseForm.categoryId)
    );
    if (!selectedCategory) return setFormError("Choose a valid expense category.");

    const payload = {
      ...expenseForm,
      categoryId: Number(expenseForm.categoryId),
      title: selectedCategory.name,
      totalAmount: amount,
    };
    if (editingExpenseId === null) {
      const created = await addSharedExpense(payload);
      if (created) {
        setExpandedId(created.id);
        setNotice("Shared expense created. You can now add members.");
      }
    } else {
      await editSharedExpense(editingExpenseId, payload);
      setNotice("Shared expense updated.");
    }
    resetExpenseForm();
  }

  function startExpenseEdit(expense) {
    const matchedCategory = expenseCategories.find(
      (category) =>
        category.id === Number(expense.categoryId) ||
        category.name.toLowerCase() === String(expense.title).toLowerCase()
    );
    setExpenseForm({
      categoryId: matchedCategory ? String(matchedCategory.id) : "",
      totalAmount: String(expense.totalAmount),
      date: expense.date,
      period: expense.period || "monthly",
    });
    setEditingExpenseId(expense.id);
    setFormError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeExpense(expense) {
    if (!window.confirm(`Delete “${expense.title}” and all of its members?`)) return;
    await deleteSharedExpense(expense.id);
    if (expandedId === expense.id) setExpandedId(null);
    if (editingExpenseId === expense.id) resetExpenseForm();
    setNotice("Shared expense deleted.");
  }

  function openMembers(expenseId) {
    setExpandedId((current) => current === expenseId ? null : expenseId);
    setMemberForm(EMPTY_MEMBER);
    setEditingMemberId(null);
    setMemberError("");
  }

  async function submitMember(event, expense) {
    event.preventDefault();
    const share = Number(memberForm.share);
    if (!memberForm.name.trim()) return setMemberError("Enter the member's name.");
    if (!Number.isFinite(share) || share <= 0) return setMemberError("Enter a share greater than $0.");

    const otherAssigned = expense.members
      .filter((member) => member.id !== editingMemberId)
      .reduce((sum, member) => sum + Number(member.share || 0), 0);
    if (otherAssigned + share > Number(expense.totalAmount) + 0.001) {
      return setMemberError(`The assigned shares cannot exceed ${formatCurrency(expense.totalAmount)}.`);
    }

    const payload = { name: memberForm.name.trim(), share, paid: memberForm.paid };
    if (editingMemberId === null) await addMember(expense.id, payload);
    else await editMember(expense.id, editingMemberId, payload);
    setMemberForm(EMPTY_MEMBER);
    setEditingMemberId(null);
    setMemberError("");
  }

  function startMemberEdit(member) {
    setMemberForm({ name: member.name, share: String(member.share), paid: member.paid });
    setEditingMemberId(member.id);
    setMemberError("");
  }

  return (
    <div className="shared-page">
      <header className="shared-header">
        <div>
          <p className="eyebrow">Split costs clearly</p>
          <h1>Shared expenses</h1>
          <p>Create group expenses, assign each member's share, and track who has paid.</p>
        </div>
      </header>

      <section className="shared-summary-grid" aria-label="Shared expense summary">
        <Summary label="Total shared" value={formatCurrency(totals.total)} note={`${sharedExpenses.length} shared expense${sharedExpenses.length === 1 ? "" : "s"}`} tone="forest" />
        <Summary label="Paid" value={formatCurrency(totals.paid)} note="Marked as settled by members" tone="mint" />
        <Summary label="Outstanding" value={formatCurrency(totals.outstanding)} note="Still owed by assigned members" tone="peach" />
        <Summary label="Unassigned" value={formatCurrency(totals.unassigned)} note="Not yet allocated to a member" tone="sand" />
      </section>

      <div className="shared-layout">
        <section className="shared-form-card">
          <p className="eyebrow">{editingExpenseId === null ? "Create a split" : "Update expense"}</p>
          <h2>{editingExpenseId === null ? "Add shared expense" : "Edit shared expense"}</h2>
          <p className="shared-form-card__intro">Enter the full bill first, then add the people sharing it.</p>
          <form onSubmit={submitExpense}>
            <label htmlFor="shared-category">Expense category</label>
            <select
              id="shared-category"
              value={expenseForm.categoryId}
              onChange={(event) => updateExpenseField("categoryId", event.target.value)}
              disabled={categoriesLoading || expenseCategories.length === 0}
            >
              <option value="">
                {categoriesLoading
                  ? "Loading categories…"
                  : expenseCategories.length === 0
                    ? "Create an expense category first"
                    : "Select a category"}
              </option>
              {expenseCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <label htmlFor="shared-amount">Total amount</label>
            <div className="currency-input">
              <span>$</span>
              <input
                id="shared-amount"
                min={editingExpenseId !== null ? amountAlreadyPaid : 0}
                step="0.01"
                inputMode="decimal"
                placeholder="180.00"
                type="number"
                value={expenseForm.totalAmount}
                onChange={(event) => updateExpenseField("totalAmount", event.target.value)}
              />
            </div>

            <label htmlFor="shared-period">Expense period</label>
            <select
              id="shared-period"
              value={expenseForm.period}
              onChange={(event) => updateExpenseField("period", event.target.value)}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>

            <label htmlFor="shared-date">Date</label>
            <input id="shared-date" type="date" value={expenseForm.date} onChange={(event) => updateExpenseField("date", event.target.value)} />

            {formError && <p className="shared-error" role="alert">{formError}</p>}
            {error && <p className="shared-error" role="alert">{error}</p>}
            {notice && <p className="shared-success" role="status">{notice}</p>}

            <div className="shared-form-actions">
              <button className="button button--primary" disabled={loading} type="submit">{loading ? "Saving…" : editingExpenseId === null ? "Create expense" : "Save changes"}</button>
              {editingExpenseId !== null && <button className="button button--secondary" onClick={resetExpenseForm} type="button">Cancel</button>}
            </div>
          </form>
        </section>

        <section className="shared-list-card">
          <div className="shared-list-header">
            <div><p className="eyebrow">Group balances</p><h2>Your shared expenses</h2></div>
            <span>{sharedExpenses.length} total</span>
          </div>

          {sharedExpenses.length ? (
            <div className="shared-cards">
              {sharedExpenses.map((expense) => {
                const assigned = expense.members.reduce((sum, member) => sum + Number(member.share || 0), 0);
                const paid = expense.members.reduce((sum, member) => sum + (member.paid ? Number(member.share || 0) : 0), 0);
                const outstanding = expense.members.reduce((sum, member) => sum + (!member.paid ? Number(member.share || 0) : 0), 0);
                const assignedPercent = expense.totalAmount ? Math.min((assigned / expense.totalAmount) * 100, 100) : 0;
                const isExpanded = expandedId === expense.id;
                return (
                  <article className="shared-card" key={expense.id}>
                    <div className="shared-card__top">
                      <div className="shared-card__identity">
                        <div><strong>{expense.title}</strong><span>{formatPeriod(expense.period)} · {formatDate(expense.date)} · {expense.members.length} member{expense.members.length === 1 ? "" : "s"}</span></div>
                      </div>
                      <span className={`status ${outstanding ? "status--warning" : ""}`}>{expense.members.length === 0 ? "Add members" : outstanding ? `${formatCurrency(outstanding)} due` : "Settled"}</span>
                    </div>

                    <div className="shared-card__numbers">
                      <div><span>Total</span><strong>{formatCurrency(expense.totalAmount)}</strong></div>
                      <div><span>Assigned</span><strong>{formatCurrency(assigned)}</strong></div>
                      <div><span>Paid</span><strong>{formatCurrency(paid)}</strong></div>
                    </div>

                    <div className="shared-progress" aria-label={`${Math.round(assignedPercent)} percent assigned`}><span style={{ width: `${assignedPercent}%` }} /></div>
                    <div className="shared-card__footer">
                      <p>{assigned < expense.totalAmount ? `${formatCurrency(expense.totalAmount - assigned)} still needs to be assigned.` : "The full amount has been assigned."}</p>
                      <div>
                        <button onClick={() => openMembers(expense.id)} type="button">{isExpanded ? "Hide members" : "Manage members"}</button>
                        <button onClick={() => startExpenseEdit(expense)} type="button">Edit</button>
                        <button className="danger-link" onClick={() => removeExpense(expense)} type="button">Delete</button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="member-panel">
                        <div className="member-panel__header"><div><strong>Members</strong><span>Assign shares and mark payments as received.</span></div><span>{formatCurrency(assigned)} / {formatCurrency(expense.totalAmount)}</span></div>

                        {expense.members.length > 0 && (
                          <div className="member-list">
                            {expense.members.map((member) => (
                              <div className="member-row" key={member.id}>
                                <span className="member-avatar">{getInitials(member.name)}</span>
                                <div className="member-copy"><strong>{member.name}</strong><span>{formatCurrency(member.share)} share</span></div>
                                <button className={`payment-toggle ${member.paid ? "is-paid" : ""}`} onClick={() => toggleMemberPaid(expense.id, member.id)} type="button">{member.paid ? "Paid" : "Unpaid"}</button>
                                <button className="member-action" onClick={() => startMemberEdit(member)} type="button">Edit</button>
                                <button className="member-action member-action--danger" onClick={() => removeMember(expense.id, member.id)} type="button">Remove</button>
                              </div>
                            ))}
                          </div>
                        )}

                        <form className="member-form" onSubmit={(event) => submitMember(event, expense)}>
                          <div><label htmlFor={`member-name-${expense.id}`}>Member name</label><input id={`member-name-${expense.id}`} placeholder="Sam Lee" value={memberForm.name} onChange={(event) => { setMemberForm((current) => ({ ...current, name: event.target.value })); setMemberError(""); }} /></div>
                          <div><label htmlFor={`member-share-${expense.id}`}>Share</label><div className="currency-input currency-input--small"><span>$</span><input id={`member-share-${expense.id}`} min="0" step="0.01" inputMode="decimal" placeholder="60.00" type="number" value={memberForm.share} onChange={(event) => { setMemberForm((current) => ({ ...current, share: event.target.value })); setMemberError(""); }} /></div></div>
                          <label className="paid-checkbox"><input checked={memberForm.paid} onChange={(event) => setMemberForm((current) => ({ ...current, paid: event.target.checked }))} type="checkbox" />Already paid</label>
                          <button className="button button--primary" disabled={loading} type="submit">{editingMemberId === null ? "Add member" : "Save member"}</button>
                          {editingMemberId !== null && <button className="button button--secondary" onClick={() => { setMemberForm(EMPTY_MEMBER); setEditingMemberId(null); setMemberError(""); }} type="button">Cancel</button>}
                        </form>
                        {memberError && <p className="shared-error member-error" role="alert">{memberError}</p>}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="shared-empty"><span>↔</span><strong>No shared expenses yet</strong><p>Create your first group expense, then add the members involved.</p></div>
          )}
        </section>
      </div>
    </div>
  );
}

function Summary({ label, value, note, tone }) {
  return <article className={`shared-summary shared-summary--${tone}`}><span>{label}</span><strong>{value}</strong><p>{note}</p></article>;
}

function formatPeriod(period) {
  const labels = {
    weekly: "Weekly",
    monthly: "Monthly",
    yearly: "Yearly",
  };

  return labels[period] || "Monthly";
}

function formatDate(value) {
  if (!value) return "No date";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

function getInitials(name) {
  return name.split(" ").filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}