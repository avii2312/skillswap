import { Pool } from 'pg';

// Simple ID generator (compatible with CUID format)
function generateId(): string {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  let id = 'c';
  for (let i = 0; i < 24; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

// Format Date to ISO string for PostgreSQL
function toPgDate(value: any): any {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}

// Convert values in object for PostgreSQL
function convertToPgValues(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(convertToPgValues);
  if (obj instanceof Date) return toPgDate(obj);
  if (typeof obj !== 'object') return obj;

  const result: any = {};
  for (const key in obj) {
    result[key] = convertToPgValues(obj[key]);
  }
  return result;
}

const pool: Pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'seekho',
  port: parseInt(process.env.DB_PORT || '5432'),
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

// Aura branding: DB uses karma_points/karma_earned, app uses auraPoints/auraEarned
const AURA_FIELD_MAP: Record<string, string> = {
  karmaPoints: 'auraPoints',
  karmaEarned: 'auraEarned',
};
const AURA_REVERSE_MAP: Record<string, string> = {
  auraPoints: 'karmaPoints',
  auraEarned: 'karmaEarned',
};

// Helper to convert camelCase to snake_case for SQL
function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

// Helper to convert snake_case to camelCase from SQL results
function toCamelCase(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(toCamelCase);
  if (typeof obj !== 'object') return obj;

  const result: any = {};
  for (const key in obj) {
    let camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    // Apply aura field mapping (karma_points -> auraPoints)
    if (AURA_FIELD_MAP[camelKey]) camelKey = AURA_FIELD_MAP[camelKey];
    const value = obj[key];
    result[camelKey] = value instanceof Buffer
      ? value.toString('utf-8')
      : (typeof value === 'object' && value !== null && !(value instanceof Date) ? toCamelCase(value) : value);
  }
  return result;
}

// Convert camelCase object to snake_case for SQL
function toSnakeCaseObj(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(toSnakeCaseObj);
  if (obj instanceof Date) return obj;
  if (typeof obj !== 'object') return obj;

  const result: any = {};
  for (const key in obj) {
    // Reverse aura mapping before converting to snake_case (auraPoints -> karmaPoints -> karma_points)
    const mappedKey = AURA_REVERSE_MAP[key] || key;
    const snakeKey = toSnakeCase(mappedKey);
    const value = obj[key];
    result[snakeKey] = typeof value === 'object' && value !== null && !(value instanceof Date) ? toSnakeCaseObj(value) : value;
  }
  return result;
}

// PostgreSQL parameterized query counter
class ParamCounter {
  private count = 0;
  next(): string {
    this.count++;
    return `$${this.count}`;
  }
  get current(): number {
    return this.count;
  }
}

// Build WHERE clause from a Prisma-like where object (PostgreSQL $1, $2 style)
function buildWhereClause(where: any, values: any[], counter?: ParamCounter): string {
  if (!where || Object.keys(where).length === 0) return '';
  if (!counter) counter = new ParamCounter();
  // Adjust counter to match existing values length
  for (let i = 0; i < values.length; i++) counter.next();
  const conditions: string[] = [];

  for (const key in where) {
    if (key === 'OR' && Array.isArray(where[key])) {
      const orConditions: string[] = [];
      for (const orClause of where[key]) {
        const orParts: string[] = [];
        for (const orKey in orClause) {
          if (typeof orClause[orKey] === 'object' && orClause[orKey] !== null) {
            const innerConds = buildInnerCondition(orKey, orClause[orKey], values, counter);
            if (innerConds) orParts.push(innerConds);
          } else {
            orParts.push(`${toSnakeCase(orKey)} = ${counter.next()}`);
            values.push(orClause[orKey]);
          }
        }
        if (orParts.length > 0) {
          orConditions.push(`(${orParts.join(' AND ')})`);
        }
      }
      if (orConditions.length > 0) {
        conditions.push(`(${orConditions.join(' OR ')})`);
      }
    } else if (key === 'AND' && Array.isArray(where[key])) {
      const andConditions: string[] = [];
      for (const andClause of where[key]) {
        for (const andKey in andClause) {
          const cond = buildInnerCondition(andKey, andClause[andKey], values, counter);
          if (cond) andConditions.push(cond);
        }
      }
      if (andConditions.length > 0) {
        conditions.push(`(${andConditions.join(' AND ')})`);
      }
    } else {
      const cond = buildInnerCondition(key, where[key], values, counter);
      if (cond) conditions.push(cond);
    }
  }

  return conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
}

function buildInnerCondition(key: string, value: any, values: any[], counter: ParamCounter): string | null {
  const snakeKey = toSnakeCase(key);

  if (value === null || value === undefined) {
    return `${snakeKey} IS NULL`;
  }

  if (typeof value !== 'object' || value instanceof Date) {
    values.push(value instanceof Date ? toPgDate(value) : value);
    return `${snakeKey} = ${counter.next()}`;
  }

  // Handle operators
  const parts: string[] = [];

  if (value.not !== undefined) {
    if (value.not === null) {
      parts.push(`${snakeKey} IS NOT NULL`);
    } else {
      parts.push(`${snakeKey} != ${counter.next()}`);
      values.push(value.not);
    }
  }
  if (value.notIn !== undefined && Array.isArray(value.notIn)) {
    if (value.notIn.length > 0) {
      const placeholders = value.notIn.map(() => counter.next()).join(', ');
      parts.push(`${snakeKey} NOT IN (${placeholders})`);
      values.push(...value.notIn);
    }
  }
  if (value.in !== undefined && Array.isArray(value.in)) {
    if (value.in.length > 0) {
      const placeholders = value.in.map(() => counter.next()).join(', ');
      parts.push(`${snakeKey} IN (${placeholders})`);
      values.push(...value.in);
    }
  }
  if (value.contains !== undefined) {
    parts.push(`${snakeKey} ILIKE ${counter.next()}`);
    values.push(`%${value.contains}%`);
  }
  if (value.startsWith !== undefined) {
    parts.push(`${snakeKey} ILIKE ${counter.next()}`);
    values.push(`${value.startsWith}%`);
  }
  if (value.lt !== undefined) {
    parts.push(`${snakeKey} < ${counter.next()}`);
    values.push(value.lt instanceof Date ? toPgDate(value.lt) : value.lt);
  }
  if (value.lte !== undefined) {
    parts.push(`${snakeKey} <= ${counter.next()}`);
    values.push(value.lte instanceof Date ? toPgDate(value.lte) : value.lte);
  }
  if (value.gt !== undefined) {
    parts.push(`${snakeKey} > ${counter.next()}`);
    values.push(value.gt instanceof Date ? toPgDate(value.gt) : value.gt);
  }
  if (value.gte !== undefined) {
    parts.push(`${snakeKey} >= ${counter.next()}`);
    values.push(value.gte instanceof Date ? toPgDate(value.gte) : value.gte);
  }
  if (value.equals !== undefined) {
    values.push(value.equals);
    return `${snakeKey} = ${counter.next()}`;
  }

  // If no operators matched, it might be a composite key like { likerId_likeeId: { likerId, likeeId } }
  if (parts.length === 0 && typeof value === 'object') {
    const innerParts: string[] = [];
    for (const innerKey in value) {
      if (typeof value[innerKey] !== 'object' || value[innerKey] === null) {
        innerParts.push(`${toSnakeCase(innerKey)} = ${counter.next()}`);
        values.push(value[innerKey]);
      }
    }
    if (innerParts.length > 0) {
      return innerParts.join(' AND ');
    }
  }

  return parts.length > 0 ? parts.join(' AND ') : null;
}

// Build ORDER BY clause
function buildOrderBy(orderBy: any): string {
  if (!orderBy) return '';
  const key = toSnakeCase(Object.keys(orderBy)[0]);
  const dir = Object.values(orderBy)[0];
  return ` ORDER BY ${key} ${dir}`;
}

// Helper to include teach/learn skills for a user
async function includeUserSkills(user: any, include: any): Promise<any> {
  if (!user || !include) return user;

  if (include.teachSkills) {
    const { rows: skills } = await pool.query(
      'SELECT ts.*, s.name as skill_name, s.category as skill_category FROM teachskill ts JOIN skill s ON ts.skill_id = s.id WHERE ts.user_id = $1',
      [user.id]
    );
    user.teachSkills = skills.map((s: any) => ({
      id: s.id,
      level: s.level,
      userId: s.user_id,
      skillId: s.skill_id,
      skill: {
        id: s.skill_id,
        name: s.skill_name,
        category: s.skill_category
      }
    }));
  }
  if (include.learnSkills) {
    const { rows: skills } = await pool.query(
      'SELECT ls.*, s.name as skill_name, s.category as skill_category FROM learnskill ls JOIN skill s ON ls.skill_id = s.id WHERE ls.user_id = $1',
      [user.id]
    );
    user.learnSkills = skills.map((s: any) => ({
      id: s.id,
      level: s.level,
      userId: s.user_id,
      skillId: s.skill_id,
      skill: {
        id: s.skill_id,
        name: s.skill_name,
        category: s.skill_category
      }
    }));
  }

  // Handle likesGiven (matches where user is liker)
  if (include.likesGiven) {
    const { rows: likes } = await pool.query(
      'SELECT * FROM "match" WHERE liker_id = $1',
      [user.id]
    );
    user.likesGiven = likes.map(toCamelCase);
  }

  return user;
}

// Helper to apply select to user object
function applySelect(obj: any, select: any): any {
  if (!select) return obj;
  const result: any = {};
  for (const key in select) {
    if (select[key] === true && obj[key] !== undefined) {
      result[key] = obj[key];
    }
    // include-style select (like teachSkills with include)
    if (typeof select[key] === 'object' && select[key] !== null) {
      result[key] = obj[key];
    }
  }
  return result;
}

// Generic helper for simple CRUD to reduce repetition
function createTableOps(tableName: string) {
  // Quote reserved words
  const quotedTable = ['match', 'user', 'session'].includes(tableName) ? `"${tableName}"` : tableName;

  return {
    _findOne: async (where: any): Promise<any> => {
      const values: any[] = [];
      const counter = new ParamCounter();
      const whereClause = buildWhereClause(where, values, counter);
      const { rows } = await pool.query(`SELECT * FROM ${quotedTable}${whereClause} LIMIT 1`, values);
      return rows[0] ? toCamelCase(rows[0]) : null;
    },

    _findMany: async (where?: any, orderBy?: any, take?: number, skip?: number): Promise<any[]> => {
      const values: any[] = [];
      const counter = new ParamCounter();
      let query = `SELECT * FROM ${quotedTable}` + buildWhereClause(where, values, counter);
      query += buildOrderBy(orderBy);
      if (take) { query += ` LIMIT ${counter.next()}`; values.push(take); }
      if (skip) { query += ` OFFSET ${counter.next()}`; values.push(skip); }
      const { rows } = await pool.query(query, values);
      return rows.map(toCamelCase);
    },

    _create: async (data: any): Promise<any> => {
      let snakeData = toSnakeCaseObj(data);
      snakeData = convertToPgValues(snakeData);
      if (!snakeData.id) snakeData.id = generateId();
      const keys = Object.keys(snakeData);
      const values = Object.values(snakeData);
      const counter = new ParamCounter();
      const placeholders = keys.map(() => counter.next()).join(', ');
      const { rows } = await pool.query(
        `INSERT INTO ${quotedTable} (${keys.join(', ')}) VALUES (${placeholders}) RETURNING *`,
        values
      );
      return toCamelCase(rows[0]);
    },

    _update: async (where: any, data: any): Promise<any> => {
      let snakeData = toSnakeCaseObj(data);
      snakeData = convertToPgValues(snakeData);
      const counter = new ParamCounter();
      const updates = Object.keys(snakeData).map(k => `${k} = ${counter.next()}`).join(', ');
      const updateValues = Object.values(snakeData);
      const whereValues: any[] = [];
      const whereClause = buildWhereClause(where, whereValues, counter);
      const { rows } = await pool.query(
        `UPDATE ${quotedTable} SET ${updates}${whereClause} RETURNING *`,
        [...updateValues, ...whereValues]
      );
      return rows[0] ? toCamelCase(rows[0]) : null;
    },

    _delete: async (where: any): Promise<any> => {
      const values: any[] = [];
      const counter = new ParamCounter();
      const whereClause = buildWhereClause(where, values, counter);
      await pool.query(`DELETE FROM ${quotedTable}${whereClause}`, values);
      return { id: where.id };
    },

    _deleteMany: async (where?: any): Promise<{ count: number }> => {
      const values: any[] = [];
      const counter = new ParamCounter();
      const whereClause = buildWhereClause(where, values, counter);
      const result = await pool.query(`DELETE FROM ${quotedTable}${whereClause}`, values);
      return { count: result.rowCount || 0 };
    },

    _count: async (where?: any): Promise<number> => {
      const values: any[] = [];
      const counter = new ParamCounter();
      const whereClause = buildWhereClause(where, values, counter);
      const { rows } = await pool.query(`SELECT COUNT(*) as count FROM ${quotedTable}${whereClause}`, values);
      return Number(rows[0].count);
    },
  };
}

// Database wrapper that provides Prisma-like interface
export const db = {
  $transaction: async (operations: any[]): Promise<any[]> => {
    const results: any[] = [];
    for (const op of operations) {
      const result = typeof op === 'function' ? await op() : await op;
      results.push(result);
    }
    return results;
  },

  // User operations
  user: {
    findUnique: async (args: { where: any; include?: any; select?: any }) => {
      const { where, include, select } = args;
      const ops = createTableOps('user');
      let user = await ops._findOne(where);
      if (!user) return null;

      if (include) {
        user = await includeUserSkills(user, include);
      }

      if (select) {
        if (select.teachSkills || select.learnSkills) {
          user = await includeUserSkills(user, {
            teachSkills: select.teachSkills,
            learnSkills: select.learnSkills,
          });
        }
        user = applySelect(user, select);
      }

      return user;
    },

    findFirst: async (args: { where?: any; include?: any }) => {
      return db.user.findUnique({ where: args.where, include: args.include });
    },

    findMany: async (args?: { where?: any; include?: any; orderBy?: any; take?: number; skip?: number; select?: any }) => {
      const { where, include, orderBy, take, skip } = args || {};
      const ops = createTableOps('user');
      let users = await ops._findMany(where, orderBy, take, skip);

      if (include) {
        users = await Promise.all(users.map(u => includeUserSkills(u, include)));
      }

      return users;
    },

    create: async (args: { data: any }) => {
      let data = toSnakeCaseObj(args.data);
      data = convertToPgValues(data);
      if (!data.id) data.id = generateId();
      if (!data.updated_at) data.updated_at = new Date().toISOString();

      const keys = Object.keys(data);
      const values = Object.values(data);
      const counter = new ParamCounter();
      const placeholders = keys.map(() => counter.next()).join(', ');

      await pool.query(`INSERT INTO "user" (${keys.join(', ')}) VALUES (${placeholders})`, values);
      return db.user.findUnique({ where: { id: data.id } });
    },

    update: async (args: { where: any; data: any }) => {
      const { where, data } = args;
      let snakeData = toSnakeCaseObj(data);
      snakeData = convertToPgValues(snakeData);
      if (!snakeData.updated_at) snakeData.updated_at = new Date().toISOString();

      const counter = new ParamCounter();
      const updates = Object.keys(snakeData).map(k => `${k} = ${counter.next()}`).join(', ');
      const whereValues: any[] = [];
      const whereClause = buildWhereClause(where, whereValues, counter);
      const values = [...Object.values(snakeData), ...whereValues];

      await pool.query(`UPDATE "user" SET ${updates}${whereClause}`, values);
      return db.user.findUnique({ where });
    },

    delete: async (args: { where: any }) => {
      const ops = createTableOps('user');
      return ops._delete(args.where);
    },

    count: async (args?: { where?: any }) => {
      const ops = createTableOps('user');
      return ops._count(args?.where);
    }
  },

  // Skill operations
  skill: {
    findMany: async (args?: { where?: any; orderBy?: any }) => {
      const ops = createTableOps('skill');
      return ops._findMany(args?.where, args?.orderBy);
    },

    findUnique: async (args: { where: any }) => {
      const ops = createTableOps('skill');
      return ops._findOne(args.where);
    },

    create: async (args: { data: any }) => {
      const ops = createTableOps('skill');
      return ops._create(args.data);
    },

    count: async (args?: { where?: any }) => {
      const ops = createTableOps('skill');
      return ops._count(args?.where);
    },

    groupBy: async (args: { by: string[]; _count?: any; orderBy?: any }) => {
      const { by, orderBy } = args;
      const groupByCol = toSnakeCase(by[0]);
      let query = `SELECT ${groupByCol}, COUNT(*) as cnt FROM skill GROUP BY ${groupByCol}`;
      if (orderBy) query += buildOrderBy(orderBy);
      const { rows } = await pool.query(query);
      return rows.map((row: any) => ({
        category: row[groupByCol],
        _count: { id: Number(row.cnt) }
      }));
    },

    delete: async (args: { where: any }) => {
      const ops = createTableOps('skill');
      return ops._delete(args.where);
    }
  },

  // TeachSkill operations
  teachSkill: {
    create: async (args: { data: any }) => {
      const ops = createTableOps('teachskill');
      return ops._create(args.data);
    },
    count: async (args?: { where?: any }) => {
      const ops = createTableOps('teachskill');
      return ops._count(args?.where);
    },
    deleteMany: async (args?: { where?: any }) => {
      const ops = createTableOps('teachskill');
      return ops._deleteMany(args?.where);
    }
  },

  // LearnSkill operations
  learnSkill: {
    create: async (args: { data: any }) => {
      const ops = createTableOps('learnskill');
      return ops._create(args.data);
    },
    count: async (args?: { where?: any }) => {
      const ops = createTableOps('learnskill');
      return ops._count(args?.where);
    },
    deleteMany: async (args?: { where?: any }) => {
      const ops = createTableOps('learnskill');
      return ops._deleteMany(args?.where);
    }
  },

  // Session operations
  session: {
    findUnique: async (args: { where: any; include?: any }) => {
      const { where, include } = args;
      const ops = createTableOps('session');
      const session = await ops._findOne(where);
      if (!session) return null;

      if (include) {
        if (include.teacher) {
          const teacher = await db.user.findUnique({ where: { id: session.teacherId } });
          if (teacher) { const { password, ...t } = teacher; session.teacher = t; }
        }
        if (include.learner) {
          const learner = await db.user.findUnique({ where: { id: session.learnerId } });
          if (learner) { const { password, ...l } = learner; session.learner = l; }
        }
      }

      return session;
    },

    findMany: async (args?: { where?: any; include?: any; orderBy?: any }) => {
      const { where, include, orderBy } = args || {};
      const ops = createTableOps('session');
      let sessions = await ops._findMany(where, orderBy);

      if (include) {
        sessions = await Promise.all(sessions.map(async (session: any) => {
          if (include.teacher) {
            const teacher = await db.user.findUnique({ where: { id: session.teacherId } });
            if (teacher) { const { password, ...t } = teacher; session.teacher = t; }
          }
          if (include.learner) {
            const learner = await db.user.findUnique({ where: { id: session.learnerId } });
            if (learner) { const { password, ...l } = learner; session.learner = l; }
          }
          return session;
        }));
      }

      return sessions;
    },

    create: async (args: { data: any; include?: any }) => {
      let data = toSnakeCaseObj(args.data);
      data = convertToPgValues(data);
      if (!data.id) data.id = generateId();
      if (!data.updated_at) data.updated_at = new Date().toISOString();
      const keys = Object.keys(data);
      const values = Object.values(data);
      const counter = new ParamCounter();
      const placeholders = keys.map(() => counter.next()).join(', ');
      const { rows } = await pool.query(
        `INSERT INTO "session" (${keys.join(', ')}) VALUES (${placeholders}) RETURNING *`, values
      );
      const session = toCamelCase(rows[0]);

      if (args.include) {
        if (args.include.teacher) {
          const teacher = await db.user.findUnique({ where: { id: session.teacherId } });
          if (teacher) { const { password, ...t } = teacher; session.teacher = t; }
        }
        if (args.include.learner) {
          const learner = await db.user.findUnique({ where: { id: session.learnerId } });
          if (learner) { const { password, ...l } = learner; session.learner = l; }
        }
      }

      return session;
    },

    update: async (args: { where: any; data: any; include?: any }) => {
      const { where, data } = args;
      let snakeData = toSnakeCaseObj(data);
      snakeData = convertToPgValues(snakeData);
      if (!snakeData.updated_at) snakeData.updated_at = new Date().toISOString();
      const counter = new ParamCounter();
      const updates = Object.keys(snakeData).map(k => `${k} = ${counter.next()}`).join(', ');
      const whereValues: any[] = [];
      const whereClause = buildWhereClause(where, whereValues, counter);
      const { rows } = await pool.query(
        `UPDATE "session" SET ${updates}${whereClause} RETURNING *`,
        [...Object.values(snakeData), ...whereValues]
      );
      const session = rows[0] ? toCamelCase(rows[0]) : null;

      if (session && args.include) {
        if (args.include.teacher) {
          const teacher = await db.user.findUnique({ where: { id: session.teacherId } });
          if (teacher) { const { password, ...t } = teacher; session.teacher = t; }
        }
        if (args.include.learner) {
          const learner = await db.user.findUnique({ where: { id: session.learnerId } });
          if (learner) { const { password, ...l } = learner; session.learner = l; }
        }
      }

      return session;
    },

    delete: async (args: { where: any }) => {
      const ops = createTableOps('session');
      return ops._delete(args.where);
    }
  },

  // Match operations
  match: {
    findMany: async (args?: { where?: any; include?: any; select?: any }) => {
      const { where, include } = args || {};
      const ops = createTableOps('match');
      let matches = await ops._findMany(where);

      if (include) {
        matches = await Promise.all(matches.map(async (match: any) => {
          if (include.liker) {
            const includeSkills = typeof include.liker === 'object' ? include.liker.include : undefined;
            match.liker = await db.user.findUnique({ where: { id: match.likerId }, include: includeSkills });
          }
          if (include.likee) {
            const includeSkills = typeof include.likee === 'object' ? include.likee.include : undefined;
            match.likee = await db.user.findUnique({ where: { id: match.likeeId }, include: includeSkills });
          }
          return match;
        }));
      }

      return matches;
    },

    create: async (args: { data: any }) => {
      const ops = createTableOps('match');
      return ops._create(args.data);
    },

    findFirst: async (args: { where?: any }) => {
      const ops = createTableOps('match');
      return ops._findOne(args.where);
    },

    findUnique: async (args: { where: any }) => {
      const ops = createTableOps('match');
      return ops._findOne(args.where);
    },

    update: async (args: { where: any; data: any }) => {
      const ops = createTableOps('match');
      return ops._update(args.where, args.data);
    },

    upsert: async (args: { where: any; update: any; create: any }) => {
      const existing = await db.match.findFirst({ where: args.where });
      if (existing) {
        return db.match.update({ where: { id: existing.id }, data: args.update });
      }
      return db.match.create({ data: args.create });
    }
  },

  // Conversation operations
  conversation: {
    findMany: async (args?: { where?: any; include?: any; orderBy?: any; skip?: number; take?: number }) => {
      const { where, include, orderBy, skip, take } = args || {};
      const ops = createTableOps('conversation');
      let conversations = await ops._findMany(where, orderBy, take, skip);

      if (include) {
        conversations = await Promise.all(conversations.map(async (conv: any) => {
          if (include.user1) {
            const user1 = await db.user.findUnique({ where: { id: conv.user1Id } });
            conv.user1 = include.user1.select ? applySelect(user1, include.user1.select) : user1;
          }
          if (include.user2) {
            const user2 = await db.user.findUnique({ where: { id: conv.user2Id } });
            conv.user2 = include.user2.select ? applySelect(user2, include.user2.select) : user2;
          }
          if (include.messages) {
            const msgArgs: any = { where: { conversationId: conv.id } };
            if (include.messages.orderBy) msgArgs.orderBy = include.messages.orderBy;
            if (include.messages.take) msgArgs.take = include.messages.take;
            conv.messages = await db.message.findMany(msgArgs);
          }
          return conv;
        }));
      }

      return conversations;
    },

    create: async (args: { data: any; include?: any }) => {
      let data = toSnakeCaseObj(args.data);
      data = convertToPgValues(data);
      if (!data.id) data.id = generateId();
      if (!data.updated_at) data.updated_at = new Date().toISOString();
      const keys = Object.keys(data);
      const values = Object.values(data);
      const counter = new ParamCounter();
      const placeholders = keys.map(() => counter.next()).join(', ');
      const { rows } = await pool.query(
        `INSERT INTO conversation (${keys.join(', ')}) VALUES (${placeholders}) RETURNING *`, values
      );
      let conv = toCamelCase(rows[0]);

      if (args.include) {
        if (args.include.user1) {
          const user1 = await db.user.findUnique({ where: { id: conv.user1Id } });
          conv.user1 = args.include.user1.select ? applySelect(user1, args.include.user1.select) : user1;
        }
        if (args.include.user2) {
          const user2 = await db.user.findUnique({ where: { id: conv.user2Id } });
          conv.user2 = args.include.user2.select ? applySelect(user2, args.include.user2.select) : user2;
        }
      }

      return conv;
    },

    findUnique: async (args: { where: any; include?: any }) => {
      const { where, include } = args;
      const ops = createTableOps('conversation');
      let conv = await ops._findOne(where);
      if (!conv) return null;

      if (include) {
        if (include.user1) {
          const user1 = await db.user.findUnique({ where: { id: conv.user1Id } });
          conv.user1 = include.user1.select ? applySelect(user1, include.user1.select) : user1;
        }
        if (include.user2) {
          const user2 = await db.user.findUnique({ where: { id: conv.user2Id } });
          conv.user2 = include.user2.select ? applySelect(user2, include.user2.select) : user2;
        }
      }

      return conv;
    },

    update: async (args: { where: any; data: any }) => {
      const { where, data } = args;
      let snakeData = toSnakeCaseObj(data);
      snakeData = convertToPgValues(snakeData);
      if (!snakeData.updated_at) snakeData.updated_at = new Date().toISOString();
      const counter = new ParamCounter();
      const updates = Object.keys(snakeData).map(k => `${k} = ${counter.next()}`).join(', ');
      const whereValues: any[] = [];
      const whereClause = buildWhereClause(where, whereValues, counter);
      const { rows } = await pool.query(
        `UPDATE conversation SET ${updates}${whereClause} RETURNING *`,
        [...Object.values(snakeData), ...whereValues]
      );
      return rows[0] ? toCamelCase(rows[0]) : null;
    },

    delete: async (args: { where: any }) => {
      const ops = createTableOps('conversation');
      return ops._delete(args.where);
    },

    count: async (args?: { where?: any }) => {
      const ops = createTableOps('conversation');
      return ops._count(args?.where);
    },

    upsert: async (args: { where: any; update: any; create: any }) => {
      const existing = await db.conversation.findUnique({ where: args.where });
      if (existing) {
        return db.conversation.update({ where: { id: existing.id }, data: args.update });
      }
      return db.conversation.create({ data: args.create });
    }
  },

  // Message operations
  message: {
    findMany: async (args?: { where?: any; include?: any; orderBy?: any; take?: number; skip?: number }) => {
      const { where, include, orderBy, take, skip } = args || {};
      const ops = createTableOps('message');
      let messages = await ops._findMany(where, orderBy, take, skip);

      if (include?.sender) {
        messages = await Promise.all(messages.map(async (msg: any) => {
          const sender = await db.user.findUnique({ where: { id: msg.senderId } });
          if (sender) {
            msg.sender = include.sender.select ? applySelect(sender, include.sender.select) : sender;
          }
          return msg;
        }));
      }

      return messages;
    },

    create: async (args: { data: any; include?: any }) => {
      const ops = createTableOps('message');
      let msg = await ops._create(args.data);

      if (args.include?.sender) {
        const sender = await db.user.findUnique({ where: { id: msg.senderId } });
        if (sender) {
          msg.sender = args.include.sender.select ? applySelect(sender, args.include.sender.select) : sender;
        }
      }

      return msg;
    },

    updateMany: async (args: { where?: any; data: any }) => {
      const { where, data } = args;
      let snakeData = toSnakeCaseObj(data);
      snakeData = convertToPgValues(snakeData);
      const counter = new ParamCounter();
      const updates = Object.keys(snakeData).map(k => `${k} = ${counter.next()}`).join(', ');
      const values: any[] = [...Object.values(snakeData)];

      let query = `UPDATE message SET ${updates}`;
      if (where) {
        const whereValues: any[] = [];
        const whereClause = buildWhereClause(where, whereValues, counter);
        query += whereClause;
        values.push(...whereValues);
      }

      const result = await pool.query(query, values);
      return { count: result.rowCount || 0 };
    },

    count: async (args?: { where?: any }) => {
      const ops = createTableOps('message');
      return ops._count(args?.where);
    }
  },

  // RefreshToken operations
  refreshToken: {
    findUnique: async (args: { where: any; include?: any }) => {
      const { where, include } = args;
      const ops = createTableOps('refreshtoken');
      let token = await ops._findOne(where);
      if (!token) return null;

      if (include?.user) {
        const { rows } = await pool.query('SELECT * FROM "user" WHERE id = $1', [token.userId]);
        if (rows[0]) token.user = toCamelCase(rows[0]);
      }

      return token;
    },

    create: async (args: { data: any }) => {
      const ops = createTableOps('refreshtoken');
      return ops._create(args.data);
    },

    findFirst: async (args: { where?: any }) => {
      const ops = createTableOps('refreshtoken');
      return ops._findOne(args.where);
    },

    deleteMany: async (args?: { where?: any }) => {
      const ops = createTableOps('refreshtoken');
      return ops._deleteMany(args?.where);
    },

    delete: async (args: { where: any }) => {
      const ops = createTableOps('refreshtoken');
      return ops._delete(args.where);
    }
  },

  // Reward operations
  reward: {
    findMany: async (args?: { where?: any; orderBy?: any }) => {
      const ops = createTableOps('reward');
      return ops._findMany(args?.where, args?.orderBy);
    },
    findUnique: async (args: { where: any }) => {
      const ops = createTableOps('reward');
      return ops._findOne(args.where);
    },
    create: async (args: { data: any }) => {
      let data = toSnakeCaseObj(args.data);
      data = convertToPgValues(data);
      if (!data.id) data.id = generateId();
      if (!data.updated_at) data.updated_at = new Date().toISOString();
      const ops = createTableOps('reward');
      return ops._create({ ...args.data, updatedAt: new Date() });
    },
    count: async (args?: { where?: any }) => {
      const ops = createTableOps('reward');
      return ops._count(args?.where);
    }
  },

  // RewardClaim operations
  rewardClaim: {
    create: async (args: { data: any }) => {
      const ops = createTableOps('rewardclaim');
      return ops._create(args.data);
    },
    findMany: async (args?: { where?: any }) => {
      const ops = createTableOps('rewardclaim');
      return ops._findMany(args?.where);
    },
    findFirst: async (args?: { where?: any }) => {
      const ops = createTableOps('rewardclaim');
      return ops._findOne(args?.where);
    }
  },

  // SessionReview operations
  sessionReview: {
    findMany: async (args?: { where?: any; include?: any }) => {
      const { where, include } = args || {};
      const ops = createTableOps('sessionreview');
      let reviews = await ops._findMany(where);

      if (include) {
        reviews = await Promise.all(reviews.map(async (review: any) => {
          if (include.reviewer) {
            review.reviewer = await db.user.findUnique({ where: { id: review.reviewerId } });
          }
          if (include.reviewee) {
            review.reviewee = await db.user.findUnique({ where: { id: review.revieweeId } });
          }
          return review;
        }));
      }

      return reviews;
    },

    findUnique: async (args: { where: any }) => {
      const ops = createTableOps('sessionreview');
      return ops._findOne(args.where);
    },

    findFirst: async (args: { where: any }) => {
      return db.sessionReview.findUnique(args);
    },

    create: async (args: { data: any }) => {
      const ops = createTableOps('sessionreview');
      return ops._create(args.data);
    }
  },

  // Notification operations
  notification: {
    create: async (args: { data: any }) => {
      const ops = createTableOps('notification');
      return ops._create(args.data);
    },

    findMany: async (args?: { where?: any; orderBy?: any; take?: number; skip?: number }) => {
      const { where, orderBy, take, skip } = args || {};
      const ops = createTableOps('notification');
      return ops._findMany(where, orderBy, take, skip);
    },

    count: async (args?: { where?: any }) => {
      const ops = createTableOps('notification');
      return ops._count(args?.where);
    },

    update: async (args: { where: any; data: any }) => {
      const ops = createTableOps('notification');
      return ops._update(args.where, args.data);
    },

    updateMany: async (args: { where: any; data: any }) => {
      const { where, data } = args;
      let snakeData = toSnakeCaseObj(data);
      snakeData = convertToPgValues(snakeData);
      const counter = new ParamCounter();
      const updates = Object.keys(snakeData).map(k => `${k} = ${counter.next()}`).join(', ');
      const whereValues: any[] = [];
      const whereClause = buildWhereClause(where, whereValues, counter);
      const result = await pool.query(
        `UPDATE notification SET ${updates}${whereClause}`,
        [...Object.values(snakeData), ...whereValues]
      );
      return { count: result.rowCount || 0 };
    }
  },

  // UserDevice operations
  userDevice: {
    findMany: async (args?: { where?: any }) => {
      const ops = createTableOps('userdevice');
      return ops._findMany(args?.where);
    },
    create: async (args: { data: any }) => {
      let data = { ...args.data };
      if (!data.updatedAt) data.updatedAt = new Date();
      const ops = createTableOps('userdevice');
      return ops._create(data);
    },
    delete: async (args: { where: any }) => {
      const ops = createTableOps('userdevice');
      return ops._delete(args.where);
    }
  },

  // ════════════════════════════════════════════════════════════
  // COMMUNITY PORTAL MODELS
  // ════════════════════════════════════════════════════════════

  communityGroup: {
    findUnique: async (args: { where: any; include?: any }) => {
      const { where, include } = args;
      const ops = createTableOps('community_group');
      let group = await ops._findOne(where);
      if (!group) return null;

      if (include) {
        if (include.creator) {
          const creator = await db.user.findUnique({ where: { id: group.creatorId } });
          if (creator) { const { password, ...c } = creator; group.creator = c; }
        }
        if (include.members) {
          group.members = await db.groupMember.findMany({ where: { groupId: group.id }, include: include.members === true ? undefined : include.members.include });
        }
      }

      return group;
    },

    findFirst: async (args: { where?: any; include?: any }) => {
      return db.communityGroup.findUnique({ where: args.where, include: args.include });
    },

    findMany: async (args?: { where?: any; orderBy?: any; take?: number; skip?: number; include?: any }) => {
      const { where, orderBy, take, skip, include } = args || {};
      const ops = createTableOps('community_group');
      let groups = await ops._findMany(where, orderBy, take, skip);

      if (include?.creator) {
        groups = await Promise.all(groups.map(async (g: any) => {
          const creator = await db.user.findUnique({ where: { id: g.creatorId } });
          if (creator) { const { password, ...c } = creator; g.creator = c; }
          return g;
        }));
      }

      return groups;
    },

    create: async (args: { data: any }) => {
      let data = { ...args.data };
      if (!data.updatedAt) data.updatedAt = new Date();
      const ops = createTableOps('community_group');
      const group = await ops._create(data);
      return db.communityGroup.findUnique({ where: { id: group.id } });
    },

    update: async (args: { where: any; data: any }) => {
      const { where, data } = args;
      let snakeData = toSnakeCaseObj(data);
      snakeData = convertToPgValues(snakeData);
      if (!snakeData.updated_at) snakeData.updated_at = new Date().toISOString();
      const counter = new ParamCounter();
      const updates = Object.keys(snakeData).map(k => `${k} = ${counter.next()}`).join(', ');
      const whereValues: any[] = [];
      const whereClause = buildWhereClause(where, whereValues, counter);
      await pool.query(
        `UPDATE community_group SET ${updates}${whereClause}`,
        [...Object.values(snakeData), ...whereValues]
      );
      return db.communityGroup.findUnique({ where });
    },

    delete: async (args: { where: any }) => {
      const ops = createTableOps('community_group');
      return ops._delete(args.where);
    },

    count: async (args?: { where?: any }) => {
      const ops = createTableOps('community_group');
      return ops._count(args?.where);
    }
  },

  groupMember: {
    findUnique: async (args: { where: any }) => {
      const ops = createTableOps('group_member');
      return ops._findOne(args.where);
    },
    findFirst: async (args: { where?: any }) => {
      const ops = createTableOps('group_member');
      return ops._findOne(args.where);
    },
    findMany: async (args?: { where?: any; orderBy?: any; take?: number; skip?: number; include?: any }) => {
      const { where, orderBy, take, skip, include } = args || {};
      const ops = createTableOps('group_member');
      let members = await ops._findMany(where, orderBy, take, skip);

      if (include?.user) {
        members = await Promise.all(members.map(async (m: any) => {
          const user = await db.user.findUnique({ where: { id: m.userId } });
          if (user) { const { password, ...u } = user; m.user = u; }
          return m;
        }));
      }

      return members;
    },
    create: async (args: { data: any }) => {
      const ops = createTableOps('group_member');
      return ops._create(args.data);
    },
    update: async (args: { where: any; data: any }) => {
      const ops = createTableOps('group_member');
      return ops._update(args.where, args.data);
    },
    delete: async (args: { where: any }) => {
      const ops = createTableOps('group_member');
      return ops._delete(args.where);
    },
    deleteMany: async (args?: { where?: any }) => {
      const ops = createTableOps('group_member');
      return ops._deleteMany(args?.where);
    },
    count: async (args?: { where?: any }) => {
      const ops = createTableOps('group_member');
      return ops._count(args?.where);
    }
  },

  groupPost: {
    findUnique: async (args: { where: any; include?: any }) => {
      const { where, include } = args;
      const ops = createTableOps('group_post');
      let post = await ops._findOne(where);
      if (!post) return null;

      if (include?.author) {
        const author = await db.user.findUnique({ where: { id: post.authorId } });
        if (author) { const { password, ...a } = author; post.author = a; }
      }

      return post;
    },

    findMany: async (args?: { where?: any; orderBy?: any; take?: number; skip?: number; include?: any }) => {
      const { where, orderBy, take, skip, include } = args || {};
      const ops = createTableOps('group_post');
      let posts = await ops._findMany(where, orderBy, take, skip);

      if (include?.author) {
        posts = await Promise.all(posts.map(async (p: any) => {
          const author = await db.user.findUnique({ where: { id: p.authorId } });
          if (author) { const { password, ...a } = author; p.author = a; }
          return p;
        }));
      }

      return posts;
    },

    create: async (args: { data: any }) => {
      let data = { ...args.data };
      if (!data.updatedAt) data.updatedAt = new Date();
      const ops = createTableOps('group_post');
      return ops._create(data);
    },

    update: async (args: { where: any; data: any }) => {
      const { where, data } = args;
      let d = { ...data };
      if (!d.updatedAt) d.updatedAt = new Date();
      const ops = createTableOps('group_post');
      await ops._update(where, d);
      return db.groupPost.findUnique({ where });
    },

    delete: async (args: { where: any }) => {
      const ops = createTableOps('group_post');
      return ops._delete(args.where);
    },

    count: async (args?: { where?: any }) => {
      const ops = createTableOps('group_post');
      return ops._count(args?.where);
    }
  },

  groupPostComment: {
    findMany: async (args?: { where?: any; orderBy?: any; take?: number; skip?: number; include?: any }) => {
      const { where, orderBy, take, skip, include } = args || {};
      const ops = createTableOps('group_post_comment');
      let comments = await ops._findMany(where, orderBy, take, skip);

      if (include?.author) {
        comments = await Promise.all(comments.map(async (c: any) => {
          const author = await db.user.findUnique({ where: { id: c.authorId } });
          if (author) { const { password, ...a } = author; c.author = a; }
          return c;
        }));
      }

      return comments;
    },
    create: async (args: { data: any }) => {
      const ops = createTableOps('group_post_comment');
      return ops._create(args.data);
    },
    delete: async (args: { where: any }) => {
      const ops = createTableOps('group_post_comment');
      return ops._delete(args.where);
    },
    count: async (args?: { where?: any }) => {
      const ops = createTableOps('group_post_comment');
      return ops._count(args?.where);
    }
  },

  groupPostLike: {
    findFirst: async (args: { where?: any }) => {
      const ops = createTableOps('group_post_like');
      return ops._findOne(args.where);
    },
    create: async (args: { data: any }) => {
      const ops = createTableOps('group_post_like');
      return ops._create(args.data);
    },
    delete: async (args: { where: any }) => {
      const ops = createTableOps('group_post_like');
      return ops._delete(args.where);
    },
    count: async (args?: { where?: any }) => {
      const ops = createTableOps('group_post_like');
      return ops._count(args?.where);
    }
  },

  groupEvent: {
    findUnique: async (args: { where: any; include?: any }) => {
      const { where, include } = args;
      const ops = createTableOps('group_event');
      let event = await ops._findOne(where);
      if (!event) return null;

      if (include?.creator) {
        const creator = await db.user.findUnique({ where: { id: event.creatorId } });
        if (creator) { const { password, ...c } = creator; event.creator = c; }
      }
      if (include?.group) {
        event.group = await db.communityGroup.findUnique({ where: { id: event.groupId } });
      }

      return event;
    },

    findMany: async (args?: { where?: any; orderBy?: any; take?: number; skip?: number; include?: any }) => {
      const { where, orderBy, take, skip, include } = args || {};
      const ops = createTableOps('group_event');
      let events = await ops._findMany(where, orderBy, take, skip);

      if (include?.creator) {
        events = await Promise.all(events.map(async (e: any) => {
          const creator = await db.user.findUnique({ where: { id: e.creatorId } });
          if (creator) { const { password, ...c } = creator; e.creator = c; }
          return e;
        }));
      }

      return events;
    },

    create: async (args: { data: any }) => {
      let data = { ...args.data };
      if (!data.updatedAt) data.updatedAt = new Date();
      const ops = createTableOps('group_event');
      return ops._create(data);
    },

    update: async (args: { where: any; data: any }) => {
      const { where, data } = args;
      let d = { ...data };
      if (!d.updatedAt) d.updatedAt = new Date();
      const ops = createTableOps('group_event');
      await ops._update(where, d);
      return db.groupEvent.findUnique({ where });
    },

    delete: async (args: { where: any }) => {
      const ops = createTableOps('group_event');
      return ops._delete(args.where);
    },

    count: async (args?: { where?: any }) => {
      const ops = createTableOps('group_event');
      return ops._count(args?.where);
    }
  },

  eventAttendee: {
    findFirst: async (args: { where?: any }) => {
      const ops = createTableOps('event_attendee');
      return ops._findOne(args.where);
    },
    findMany: async (args?: { where?: any; include?: any; orderBy?: any }) => {
      const { where, include, orderBy } = args || {};
      const ops = createTableOps('event_attendee');
      let attendees = await ops._findMany(where, orderBy);

      if (include?.user) {
        attendees = await Promise.all(attendees.map(async (a: any) => {
          const user = await db.user.findUnique({ where: { id: a.userId } });
          if (user) { const { password, ...u } = user; a.user = u; }
          return a;
        }));
      }

      return attendees;
    },
    create: async (args: { data: any }) => {
      const ops = createTableOps('event_attendee');
      return ops._create(args.data);
    },
    update: async (args: { where: any; data: any }) => {
      const ops = createTableOps('event_attendee');
      return ops._update(args.where, args.data);
    },
    delete: async (args: { where: any }) => {
      const ops = createTableOps('event_attendee');
      return ops._delete(args.where);
    },
    count: async (args?: { where?: any }) => {
      const ops = createTableOps('event_attendee');
      return ops._count(args?.where);
    }
  },

  groupJoinRequest: {
    findFirst: async (args: { where?: any }) => {
      const ops = createTableOps('group_join_request');
      return ops._findOne(args.where);
    },
    findMany: async (args?: { where?: any; include?: any; orderBy?: any }) => {
      const { where, include, orderBy } = args || {};
      const ops = createTableOps('group_join_request');
      let requests = await ops._findMany(where, orderBy);

      if (include?.user) {
        requests = await Promise.all(requests.map(async (r: any) => {
          const user = await db.user.findUnique({ where: { id: r.userId } });
          if (user) { const { password, ...u } = user; r.user = u; }
          return r;
        }));
      }

      return requests;
    },
    create: async (args: { data: any }) => {
      const ops = createTableOps('group_join_request');
      return ops._create(args.data);
    },
    update: async (args: { where: any; data: any }) => {
      const ops = createTableOps('group_join_request');
      return ops._update(args.where, args.data);
    },
    delete: async (args: { where: any }) => {
      const ops = createTableOps('group_join_request');
      return ops._delete(args.where);
    }
  },

  // Report operations
  report: {
    findMany: async (args?: { where?: any; orderBy?: any; take?: number; skip?: number }) => {
      const ops = createTableOps('report');
      return ops._findMany(args?.where, args?.orderBy, args?.take, args?.skip);
    },
    findUnique: async (args: { where: any }) => {
      const ops = createTableOps('report');
      return ops._findOne(args.where);
    },
    create: async (args: { data: any }) => {
      let data = { ...args.data };
      if (!data.updatedAt) data.updatedAt = new Date();
      const ops = createTableOps('report');
      return ops._create(data);
    },
    update: async (args: { where: any; data: any }) => {
      const { where, data } = args;
      let d = { ...data };
      if (!d.updatedAt) d.updatedAt = new Date();
      const ops = createTableOps('report');
      await ops._update(where, d);
      return db.report.findUnique({ where });
    },
    count: async (args?: { where?: any }) => {
      const ops = createTableOps('report');
      return ops._count(args?.where);
    }
  },

  // Block operations
  block: {
    findMany: async (args?: { where?: any }) => {
      const ops = createTableOps('block');
      return ops._findMany(args?.where);
    },
    findUnique: async (args: { where: any }) => {
      const ops = createTableOps('block');
      return ops._findOne(args.where);
    },
    findFirst: async (args: { where: any }) => {
      return db.block.findUnique(args);
    },
    create: async (args: { data: any }) => {
      const ops = createTableOps('block');
      return ops._create(args.data);
    },
    delete: async (args: { where: any }) => {
      const ops = createTableOps('block');
      return ops._delete(args.where);
    },
    deleteMany: async (args?: { where?: any }) => {
      const ops = createTableOps('block');
      return ops._deleteMany(args?.where);
    },
    count: async (args?: { where?: any }) => {
      const ops = createTableOps('block');
      return ops._count(args?.where);
    }
  }
};

// Also export raw pool for custom queries
export { pool };
