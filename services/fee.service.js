const recalculateInvoice = (invoice, newPayment = null) => {
    const itemsTotal = invoice.items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const totalAmount = Math.max(0, itemsTotal - Number(invoice.discount || 0));

    if (newPayment) {
        invoice.payments.push(newPayment);
    }

    const paidAmount = invoice.payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const balanceAmount = Math.max(0, totalAmount - paidAmount);

    let status = 'PENDING';
    if (balanceAmount === 0 && totalAmount > 0) {
        status = 'PAID';
    } else if (paidAmount > 0 && balanceAmount > 0) {
        status = 'PARTIAL';
    } else if (new Date() > new Date(invoice.dueDate) && balanceAmount > 0) {
        status = 'OVERDUE';
    }

    invoice.totalAmount = totalAmount;
    invoice.paidAmount = paidAmount;
    invoice.balanceAmount = balanceAmount;
    invoice.status = status;

    return invoice;
};

module.exports = { recalculateInvoice };