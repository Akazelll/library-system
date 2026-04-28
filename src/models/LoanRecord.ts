export class LoanRecord {
  public readonly loanId: string;
  public readonly memberId: string;
  public readonly itemId: string;
  public readonly borrowDate: Date;
  private returnDate: Date | null;

  constructor(loanId: string, memberId: string, itemId: string, borrowDate: Date = new Date()) {
    this.loanId = loanId;
    this.memberId = memberId;
    this.itemId = itemId;
    this.borrowDate = borrowDate;
    this.returnDate = null;
  }

  isReturned(): boolean {
    return this.returnDate !== null;
  }

  markReturned(date: Date = new Date()): void {
    if (this.returnDate !== null) {
      throw new Error(`Pinjaman ${this.loanId} sudah dikembalikan sebelumnya.`);
    }
    this.returnDate = date;
  }

  getDaysOverdue(dueDays: number): number {
    const referenceDate = this.returnDate ?? new Date();
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysBorrowed = Math.floor((referenceDate.getTime() - this.borrowDate.getTime()) / msPerDay);
    return Math.max(0, daysBorrowed - dueDays);
  }

  getFine(dueDays: number, ratePerDay: number): number {
    return this.getDaysOverdue(dueDays) * ratePerDay;
  }
}
