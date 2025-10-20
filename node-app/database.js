const { Telemetry, syncDatabase } = require('./models');

class Database {
  constructor() {
    this.isConnected = false;
    this.init();
  }

  async init() {
    try {
      await syncDatabase();
      this.isConnected = true;
      console.log('✓ Database initialized successfully');
    } catch (error) {
      console.error('✗ Database initialization failed:', error);
    }
  }

  // Метод для добавления записи телеметрии с шифрованием
  async addTelemetry(data) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    try {
      const { accX, accY, accZ, gyroX, gyroY, gyroZ } = data;
      
      const sensorData = {
        accX: parseFloat(accX),
        accY: parseFloat(accY),
        accZ: parseFloat(accZ),
        gyroX: parseFloat(gyroX),
        gyroY: parseFloat(gyroY),
        gyroZ: parseFloat(gyroZ)
      };

      // Используем метод с шифрованием
      const record = await Telemetry.createEncrypted(sensorData);

      console.log(`✓ Encrypted data saved to database with ID: ${record.id}`);
      return record;
    } catch (error) {
      console.error('✗ Error saving encrypted data to database:', error);
      throw error;
    }
  }

  // Получаем данные с дешифровкой
  async getAllTelemetry() {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    try {
      return await Telemetry.findAllDecrypted({
        order: [['time', 'DESC']]
      });
    } catch (error) {
      console.error('Error fetching decrypted telemetry:', error);
      throw error;
    }
  }

  // Получаем последние N записей с дешифровкой
  async getRecentTelemetry(limit = 100) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    try {
      return await Telemetry.findAllDecrypted({
        order: [['time', 'DESC']],
        limit: limit
      });
    } catch (error) {
      console.error('Error fetching recent decrypted telemetry:', error);
      throw error;
    }
  }

  // Получаем данные за период с дешифровкой
  async getTelemetryByTime(seconds) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    try {
      const { Telemetry } = require('./models');
      const Sequelize = require('sequelize');
      
      // Получаем время последней записи
      const lastRecord = await Telemetry.findOne({
        order: [['time', 'DESC']]
      });

      if (!lastRecord) {
        return [];
      }

      const lastRecordTime = new Date(lastRecord.time);
      const timeThreshold = new Date(lastRecordTime.getTime() - (seconds * 1000));
      
      const records = await Telemetry.findAllDecrypted({
        where: {
          time: {
            [Sequelize.Op.gte]: timeThreshold
          }
        },
        order: [['time', 'ASC']]
      });

      console.log(`📊 Found ${records.length} decrypted records for the last ${seconds} seconds`);
      
      return records;
    } catch (error) {
      console.error('Error getting decrypted telemetry by time:', error);
      throw error;
    }
  }
}

module.exports = Database;