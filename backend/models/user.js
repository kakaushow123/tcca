import { pool } from '../config/database.js';

export const User = {
  // Criar usuário
  create: async (userData) => {
    const {
      nome,
      email,
      telefone,
      cidade,
      estado,
      tipoCadastro = 'cidadão',
      mensagem = ''
    } = userData;

    const [result] = await pool.execute(
      `INSERT INTO users (nome, email, telefone, cidade, estado, tipo_cadastro, mensagem) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [nome, email, telefone, cidade, estado, tipoCadastro, mensagem]
    );

    return { id: result.insertId, ...userData };
  },

  findByEmail: async (email) => {
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email = ? AND ativo = TRUE',
      [email]
    );
    return rows[0];
  },

  findAll: async (page = 1, limit = 10, filters = {}) => {
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM users WHERE ativo = TRUE';
    let countQuery = 'SELECT COUNT(*) as total FROM users WHERE ativo = TRUE';
    const params = [];
    const countParams = [];

    if (filters.cidade) {
      query += ' AND cidade LIKE ?';
      countQuery += ' AND cidade LIKE ?';
      params.push(`%${filters.cidade}%`);
      countParams.push(`%${filters.cidade}%`);
    }

    if (filters.estado) {
      query += ' AND estado = ?';
      countQuery += ' AND estado = ?';
      params.push(filters.estado);
      countParams.push(filters.estado);
    }

    if (filters.tipo) {
      query += ' AND tipo_cadastro = ?';
      countQuery += ' AND tipo_cadastro = ?';
      params.push(filters.tipo);
      countParams.push(filters.tipo);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [users] = await pool.execute(query, params);
    const [[countResult]] = await pool.execute(countQuery, countParams);

    return {
      users,
      total: countResult.total,
      page: parseInt(page),
      totalPages: Math.ceil(countResult.total / limit)
    };
  },

  findById: async (id) => {
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE id = ? AND ativo = TRUE',
      [id]
    );
    return rows[0];
  },

  getStats: async () => {
    const [[{ totalUsers }]] = await pool.execute(
      'SELECT COUNT(*) as totalUsers FROM users WHERE ativo = TRUE'
    );

    const [usersByState] = await pool.execute(
      `SELECT estado, COUNT(*) as count 
       FROM users 
       WHERE ativo = TRUE 
       GROUP BY estado 
       ORDER BY count DESC`
    );

    const [usersByType] = await pool.execute(
      `SELECT tipo_cadastro as tipo, COUNT(*) as count 
       FROM users 
       WHERE ativo = TRUE 
       GROUP BY tipo_cadastro`
    );

    const [recentRegistrations] = await pool.execute(
      `SELECT DATE(created_at) as date, COUNT(*) as count 
       FROM users 
       WHERE ativo = TRUE AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY DATE(created_at) 
       ORDER BY date ASC`
    );

    return {
      totalUsers,
      usersByState,
      usersByType,
      recentRegistrations
    };
  }
};