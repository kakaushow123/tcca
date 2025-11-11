import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();

async function initializeDatabase() {
  let connection;
  
  try {
    // Conectar sem especificar o banco para criá-lo
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT || 3306
    });

    console.log('✅ Conectado ao MySQL server');

    // Criar banco de dados se não existir
    await connection.execute('CREATE DATABASE IF NOT EXISTS smart_city_db');
    console.log('✅ Banco de dados criado/verificado');

    await connection.end();

    // Agora conectar ao banco específico
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: 'smart_city_db',
      port: process.env.DB_PORT || 3306,
      multipleStatements: true
    });

    // Script SQL para criar tabelas
    const sqlScript = `
      -- Tabela de usuários
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nome VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        telefone VARCHAR(20) NOT NULL,
        cidade VARCHAR(50) NOT NULL,
        estado VARCHAR(2) NOT NULL,
        tipo_cadastro ENUM('cidadão', 'empresa', 'org público', 'ong') DEFAULT 'cidadão',
        mensagem TEXT,
        ativo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );

      -- Inserir dados de exemplo (opcional)
      INSERT IGNORE INTO users (nome, email, telefone, cidade, estado, tipo_cadastro, mensagem) VALUES
      ('João Silva', 'joao.silva@email.com', '(11) 99999-9999', 'São Paulo', 'SP', 'cidadão', 'Interessado em projetos de reciclagem'),
      ('Maria Santos', 'maria.santos@email.com', '(21) 88888-8888', 'Rio de Janeiro', 'RJ', 'empresa', 'Empresa de energia solar'),
      ('Prefeitura Municipal', 'contato@prefeitura.gov.br', '(31) 77777-7777', 'Belo Horizonte', 'MG', 'org público', 'Órgão público interessado em parcerias'),
      ('ONG Verde Vida', 'contato@verdevida.org', '(41) 66666-6666', 'Curitiba', 'PR', 'ong', 'Organização não governamental ambiental');
    `;

    await connection.execute(sqlScript);
    console.log('✅ Tabelas criadas com sucesso!');
    console.log('✅ Dados de exemplo inseridos!');

    // Verificar as tabelas criadas
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('📊 Tabelas no banco:');
    tables.forEach(table => {
      console.log(`   - ${table.Tables_in_smart_city_db}`);
    });

    // Contar usuários
    const [[{ userCount }]] = await connection.execute('SELECT COUNT(*) as userCount FROM users');
    console.log(`👥 Total de usuários cadastrados: ${userCount}`);

  } catch (error) {
    console.error('❌ Erro ao inicializar banco de dados:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

initializeDatabase();