import React from 'react';

export default function BalanceBreakdown({ groupMembers = [], groupExpenses = [], currentUserId }) {
  const totalExpense = groupExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const memberCount = groupMembers.length;
  const fairShare = memberCount > 0 ? totalExpense / memberCount : 0;

  const memberBalances = groupMembers.map((member) => {
    const totalPaidByMember = groupExpenses
      .filter((exp) => Number(exp.paid_by) === Number(member.id))
      .reduce((sum, exp) => sum + Number(exp.amount), 0);

    // Sum each member's actual share across equal & custom split expenses
    const memberShare = groupExpenses.reduce((sum, exp) => {
      if (Array.isArray(exp.splits) && exp.splits.length > 0) {
        const mySplit = exp.splits.find((s) => Number(s.user_id) === Number(member.id));
        return sum + (mySplit ? Number(mySplit.amount) : 0);
      }
      return sum + (memberCount > 0 ? Number(exp.amount) / memberCount : 0);
    }, 0);

    const netBalance = totalPaidByMember - memberShare;

    return {
      ...member,
      totalPaid: totalPaidByMember,
      fairShare: memberShare,
      netBalance: netBalance
    };
  });

  // Calculate settlement transactions (who owes who)
  const getSettlementSuggestions = () => {
    if (memberCount <= 1 || totalExpense === 0) return [];

    const debtors = []; // owes money (net < 0)
    const creditors = []; // receives money (net > 0)

    memberBalances.forEach((m) => {
      const roundedNet = Math.round(m.netBalance * 100) / 100;
      if (roundedNet < -0.01) {
        debtors.push({ name: m.name, id: m.id, amount: Math.abs(roundedNet) });
      } else if (roundedNet > 0.01) {
        creditors.push({ name: m.name, id: m.id, amount: roundedNet });
      }
    });

    const settlements = [];
    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];
      const payAmount = Math.min(debtor.amount, creditor.amount);

      if (payAmount > 0.01) {
        settlements.push({
          from: debtor.name,
          to: creditor.name,
          amount: payAmount.toFixed(2)
        });
      }

      debtor.amount -= payAmount;
      creditor.amount -= payAmount;

      if (debtor.amount <= 0.01) i++;
      if (creditor.amount <= 0.01) j++;
    }

    return settlements;
  };

  const settlements = getSettlementSuggestions();

  return (
    <div className="card balance-card">
      <div className="card-header">
        <div>
          <h4 className="card-title">Member Balances</h4>
          <p className="card-subtitle">
            Includes equal &amp; custom splits ({memberCount} member{memberCount !== 1 ? 's' : ''})
          </p>
        </div>
      </div>

      <div className="balances-list">
        {memberBalances.map((m) => {
          const isCurrentUser = Number(m.id) === Number(currentUserId);
          const net = m.netBalance;
          const owes = net < -0.01;
          const receives = net > 0.01;

          return (
            <div
              key={m.id}
              className={`balance-item ${isCurrentUser ? 'current-user-item' : ''}`}
            >
              <div className="member-avatar">
                {m.name.charAt(0).toUpperCase()}
              </div>
              <div className="member-info">
                <div className="member-name-row">
                  <span className="member-name">{m.name}</span>
                  {isCurrentUser && <span className="you-tag">You</span>}
                </div>
                <div className="member-subtext">
                  <span>Paid: ₹{m.totalPaid.toFixed(2)}</span>
                  <span className="bullet-sep">•</span>
                  <span>Share: ₹{m.fairShare.toFixed(2)}</span>
                </div>
              </div>
              <div className="balance-status-tag">
                {receives ? (
                  <span className="badge badge-success">
                    Receives ₹{net.toFixed(2)}
                  </span>
                ) : owes ? (
                  <span className="badge badge-danger">
                    Owes ₹{Math.abs(net).toFixed(2)}
                  </span>
                ) : (
                  <span className="badge badge-neutral">
                    Settled (₹0.00)
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {settlements.length > 0 && (
        <div className="settlement-box">
          <h5 className="settlement-title">💡 Simplified Settlement:</h5>
          <ul className="settlement-list">
            {settlements.map((s, idx) => (
              <li key={idx} className="settlement-item">
                <strong>{s.from}</strong> owes <strong>{s.to}</strong> ₹{s.amount}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
