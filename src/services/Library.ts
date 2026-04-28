import { LibraryItem } from "../models/LibraryItem.js";
import { Member } from "../models/Member.js";
import { LoanRecord } from "../models/LoanRecord.js";
import type { Borrowable } from "../interfaces/Borrowable.js";
import type { ItemCategory, MemberStats, CatalogSummary } from "../types/index.js";

function isBorrowable(item: LibraryItem): item is LibraryItem & Borrowable {
  return (
    typeof (item as unknown as Borrowable).isAvailable === "function" &&
    typeof (item as unknown as Borrowable).borrow === "function" &&
    typeof (item as unknown as Borrowable).returnItem === "function" &&
    typeof (item as unknown as Borrowable).getBorrowCount === "function"
  );
}

export class Library {
  public name: string;
  private members: Map<string, Member>;
  private items: Map<string, LibraryItem>;
  private loanHistory: Array<LoanRecord>;
  private loanCounter: number;

  constructor(name: string) {
    this.name = name;
    this.members = new Map();
    this.items = new Map();
    this.loanHistory = [];
    this.loanCounter = 0;
  }

  addItem(item: LibraryItem): void {
    if (this.items.has(item.itemId)) {
      throw new Error(`Item dengan ID '${item.itemId}' sudah ada dalam sistem.`);
    }
    this.items.set(item.itemId, item);
  }

  registerMember(member: Member): void {
    if (this.members.has(member.memberId)) {
      throw new Error(`Anggota dengan ID '${member.memberId}' sudah terdaftar.`);
    }
    this.members.set(member.memberId, member);
  }

  findItem(itemId: string): LibraryItem {
    const item = this.items.get(itemId);
    if (!item) throw new Error(`Item dengan ID '${itemId}' tidak ditemukan.`);
    return item;
  }

  findMember(memberId: string): Member {
    const member = this.members.get(memberId);
    if (!member) throw new Error(`Anggota dengan ID '${memberId}' tidak ditemukan.`);
    return member;
  }

  searchItems(keyword: string): LibraryItem[] {
    const lower = keyword.toLowerCase();
    return Array.from(this.items.values()).filter((item) =>
      item.getTitle().toLowerCase().includes(lower)
    );
  }

  filterByCategory(category: ItemCategory): LibraryItem[] {
    return Array.from(this.items.values()).filter((item) => item.getCategory() === category);
  }

  sortByYear(descending: boolean): LibraryItem[] {
    const copy = Array.from(this.items.values());
    return copy.sort((a, b) =>
      descending ? b.getYear() - a.getYear() : a.getYear() - b.getYear()
    );
  }

  getCatalogSummary(): CatalogSummary {
    const byCategory = new Map<ItemCategory, number>();
    for (const item of this.items.values()) {
      const cat = item.getCategory();
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + 1);
    }
    return { total: this.items.size, byCategory };
  }

  borrowItem(memberId: string, itemId: string, borrowDate?: Date): LoanRecord {
    // Validation order per spec + test requirements
    const member = this.findMember(memberId);
    const item = this.findItem(itemId);

    if (!member.canBorrow()) {
      throw new Error(
        `Tidak dapat meminjam, batas pinjam aktif (${Member.MAX_LOANS} item) sudah tercapai.`
      );
    }

    if (!isBorrowable(item)) {
      throw new Error(
        `Item ini tidak dapat dipinjam. Buku digital dapat diakses langsung tanpa peminjaman.`
      );
    }

    if (!item.isAvailable()) {
      throw new Error(`Item tidak tersedia, stok habis.`);
    }

    item.borrow();
    member.addLoan(itemId);

    this.loanCounter++;
    const loanId = `LN-${String(this.loanCounter).padStart(4, "0")}`;
    const record = new LoanRecord(loanId, memberId, itemId, borrowDate ?? new Date());
    this.loanHistory.push(record);
    return record;
  }

  returnItem(memberId: string, itemId: string): LoanRecord {
    const member = this.findMember(memberId);
    this.findItem(itemId);

    if (!member.hasActiveLoan(itemId)) {
      throw new Error(`Anggota ini tidak memiliki pinjaman aktif untuk item tersebut.`);
    }

    const record = this.loanHistory
      .filter((r) => r.memberId === memberId && r.itemId === itemId && !r.isReturned())
      .pop();

    if (!record) {
      throw new Error(`Tidak ditemukan record pinjaman aktif untuk anggota '${memberId}' dan item '${itemId}'.`);
    }

    record.markReturned();
    member.removeLoan(itemId);

    const item = this.findItem(itemId);
    if (isBorrowable(item)) {
      item.returnItem();
    }

    return record;
  }

  getActiveLoans(): LoanRecord[] {
    return this.loanHistory.filter((r) => !r.isReturned());
  }

  getOverdueLoans(dueDays: number): LoanRecord[] {
    return this.getActiveLoans().filter((r) => r.getDaysOverdue(dueDays) > 0);
  }

  getMemberStats(memberId: string): MemberStats {
    const member = this.findMember(memberId);
    const memberLoans = this.loanHistory.filter((r) => r.memberId === memberId);
    const activeOverdue = memberLoans.filter((r) => !r.isReturned() && r.getDaysOverdue(7) > 0);
    const totalFine = activeOverdue.reduce((sum, r) => sum + r.getFine(7, 1000), 0);

    return {
      memberId: member.memberId,
      name: member.getName(),
      totalBorrowed: memberLoans.length,
      activeLoans: member.getActiveLoanCount(),
      totalFine,
    };
  }

  getMostBorrowedItems(topN: number): LibraryItem[] {
    return Array.from(this.items.values())
      .filter(isBorrowable)
      .sort((a, b) => b.getBorrowCount() - a.getBorrowCount())
      .slice(0, topN);
  }

  getTotalFines(dueDays: number, ratePerDay: number): number {
    return this.getOverdueLoans(dueDays).reduce(
      (sum, r) => sum + r.getFine(dueDays, ratePerDay),
      0
    );
  }
}
