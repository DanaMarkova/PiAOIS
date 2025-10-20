const { Sequelize } = require('sequelize');
const TelemetryModel = require('./Telemetry');

// Настройка подключения к PostgreSQL
const sequelize = new Sequelize({
  database: 'PiAOIS', // Имя  БД в pgAdmin
  username: 'postgres',   //  пользователь PostgreSQL
  password: '1323', //  пароль
  host: 'localhost',
  port: 5432,
  dialect: 'postgres',
  logging: false, // Отключить логи SQL запросов
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});

// Инициализация моделей
const Telemetry = TelemetryModel(sequelize, Sequelize);

// Синхронизация с базой данных
const syncDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('✓ Connection to PostgreSQL has been established successfully.');
    
    // Синхронизируем модели с БД
    await sequelize.sync({ force: false }); 
    console.log('✓ Database synchronized');
    
    return sequelize;
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    process.exit(1);
  }
};

module.exports = {
  sequelize,
  Telemetry,
  syncDatabase
};