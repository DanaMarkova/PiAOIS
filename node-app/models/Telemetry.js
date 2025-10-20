const { DataTypes } = require('sequelize');
const EncryptionService = require('./encryption');

const encryptionService = new EncryptionService();

module.exports = (sequelize, Sequelize) => {
  const Telemetry = sequelize.define('telemetry', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    time: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false
    },
    //  зашифрованные данные 
    encrypted_data: {
      type: DataTypes.TEXT,
      allowNull: false
    }
  }, {
    tableName: 'telemetry',
    timestamps: false,
    
    // Геттеры и сеттеры для автоматического шифрования/дешифрования
    getterMethods: {
      // Автоматически дешифруем данные при чтении
      accX() {
        try {
          if (this.encrypted_data) {
            const decrypted = encryptionService.decryptObject(this.encrypted_data);
            return decrypted.accX;
          }
          return null;
        } catch (error) {
          console.error('Error decrypting accX:', error);
          return null;
        }
      },
      
      accY() {
        try {
          if (this.encrypted_data) {
            const decrypted = encryptionService.decryptObject(this.encrypted_data);
            return decrypted.accY;
          }
          return null;
        } catch (error) {
          console.error('Error decrypting accY:', error);
          return null;
        }
      },
      
      accZ() {
        try {
          if (this.encrypted_data) {
            const decrypted = encryptionService.decryptObject(this.encrypted_data);
            return decrypted.accZ;
          }
          return null;
        } catch (error) {
          console.error('Error decrypting accZ:', error);
          return null;
        }
      },
      
      gyroX() {
        try {
          if (this.encrypted_data) {
            const decrypted = encryptionService.decryptObject(this.encrypted_data);
            return decrypted.gyroX;
          }
          return null;
        } catch (error) {
          console.error('Error decrypting gyroX:', error);
          return null;
        }
      },
      
      gyroY() {
        try {
          if (this.encrypted_data) {
            const decrypted = encryptionService.decryptObject(this.encrypted_data);
            return decrypted.gyroY;
          }
          return null;
        } catch (error) {
          console.error('Error decrypting gyroY:', error);
          return null;
        }
      },
      
      gyroZ() {
        try {
          if (this.encrypted_data) {
            const decrypted = encryptionService.decryptObject(this.encrypted_data);
            return decrypted.gyroZ;
          }
          return null;
        } catch (error) {
          console.error('Error decrypting gyroZ:', error);
          return null;
        }
      }
    },
    
    setterMethods: {
      // Автоматически шифруем данные при установке
      sensorData(value) {
        if (value && typeof value === 'object') {
          this.setDataValue('encrypted_data', encryptionService.encryptObject(value));
        }
      }
    }
  });

  // Статический метод для создания записи с шифрованием
  Telemetry.createEncrypted = async function(sensorData) {
    const encryptedData = encryptionService.encryptObject(sensorData);
    return await this.create({
      encrypted_data: encryptedData,
      time: new Date()
    });
  };

  // Метод для получения расшифрованных данных
  Telemetry.findAllDecrypted = async function(options = {}) {
    const records = await this.findAll(options);
    
    // Дешифруем каждую запись
    return records.map(record => {
      try {
        const decrypted = encryptionService.decryptObject(record.encrypted_data);
        return {
          id: record.id,
          time: record.time,
          ...decrypted
        };
      } catch (error) {
        console.error('Error decrypting record:', error);
        return null;
      }
    }).filter(record => record !== null);
  };

  return Telemetry;
};