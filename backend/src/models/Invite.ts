import db from '../database.js';

export interface InviteRow {
  id: number;
  inviteCode: string;
  used: number;
  usedBy: number | null;
  registeredAt: string | null;
  expiresAt: string;
  createdBy: number | null;
  createdAt: string;
}

export interface CreateInviteData {
  inviteCode: string;
  expiresAt: string;
  createdBy?: number;
}

export const Invite = {
  create(data: CreateInviteData): InviteRow {
    const stmt = db.prepare(`
      INSERT INTO invites (inviteCode, expiresAt, createdBy)
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(
      data.inviteCode,
      data.expiresAt,
      data.createdBy ?? null
    );
    return this.findById(result.lastInsertRowid as number)!;
  },

  findById(id: number): InviteRow | undefined {
    const stmt = db.prepare('SELECT * FROM invites WHERE id = ?');
    return stmt.get(id) as InviteRow | undefined;
  },

  findByCode(inviteCode: string): InviteRow | undefined {
    const stmt = db.prepare('SELECT * FROM invites WHERE inviteCode = ?');
    return stmt.get(inviteCode) as InviteRow | undefined;
  },

  findAll(): (InviteRow & { createdByUsername?: string; usedByUsername?: string })[] {
    const stmt = db.prepare(`
      SELECT 
        i.*,
        u1.username as createdByUsername,
        u2.username as usedByUsername
      FROM invites i
      LEFT JOIN users u1 ON i.createdBy = u1.id
      LEFT JOIN users u2 ON i.usedBy = u2.id
      ORDER BY i.createdAt DESC
    `);
    return stmt.all() as (InviteRow & { createdByUsername?: string; usedByUsername?: string })[];
  },

  markAsUsed(id: number, usedBy: number): void {
    const stmt = db.prepare(`
      UPDATE invites SET used = 1, usedBy = ?, registeredAt = datetime('now') WHERE id = ?
    `);
    stmt.run(usedBy, id);
  },

  deleteByCode(inviteCode: string): void {
    const stmt = db.prepare('DELETE FROM invites WHERE inviteCode = ?');
    stmt.run(inviteCode);
  },

  toResponse(invite: InviteRow & { createdByUsername?: string; usedByUsername?: string }) {
    return {
      _id: invite.id.toString(),
      id: invite.id,
      inviteCode: invite.inviteCode,
      used: Boolean(invite.used),
      usedBy: invite.usedBy,
      usedByUsername: invite.usedByUsername,
      registeredAt: invite.registeredAt,
      expiresAt: invite.expiresAt,
      createdBy: invite.createdBy,
      createdByUsername: invite.createdByUsername,
      createdAt: invite.createdAt,
    };
  }
};
