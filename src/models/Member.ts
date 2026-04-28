export class Member {
  public readonly memberId!: string;
  private name: string;
  private email: string;
  private activeLoans: Set<string>;
  public static readonly MAX_LOANS: number = 3;

  constructor(memberId: string, name: string, email: string) {
    this.name = name;
    this.email = email;
    this.activeLoans = new Set();
    Object.defineProperty(this, "memberId", {
      value: memberId,
      writable: false,
      enumerable: true,
      configurable: false,
    });
  }

  getName(): string {
    return this.name;
  }

  getEmail(): string {
    return this.email;
  }

  canBorrow(): boolean {
    return this.activeLoans.size < Member.MAX_LOANS;
  }

  addLoan(itemId: string): void {
    if (this.activeLoans.size >= Member.MAX_LOANS) {
      throw new Error(`Tidak dapat meminjam, batas pinjam aktif (${Member.MAX_LOANS} item) sudah tercapai.`);
    }
    if (this.activeLoans.has(itemId)) {
      throw new Error(`Item dengan ID '${itemId}' sudah ada dalam pinjaman aktif.`);
    }
    this.activeLoans.add(itemId);
  }

  removeLoan(itemId: string): void {
    if (!this.activeLoans.has(itemId)) {
      throw new Error(`Item dengan ID '${itemId}' tidak ditemukan dalam pinjaman aktif.`);
    }
    this.activeLoans.delete(itemId);
  }

  hasActiveLoan(itemId: string): boolean {
    return this.activeLoans.has(itemId);
  }

  getActiveLoanCount(): number {
    return this.activeLoans.size;
  }
}
