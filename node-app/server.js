const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const Database = require('./database');

class SensorRecorder {
  constructor() {
    this.db = new Database();
    this.port = null;
    this.parser = null;
    this.isRecording = false;
    this.saveInterval = null;
    this.latestData = null;
    this.isReady = false;
    
    this.initDatabase();
  }

  async initDatabase() {
    // Ждем инициализации базы данных
    setTimeout(() => {
      this.isReady = true;
      console.log('✓ Database is ready');
    }, 2000);
  }

  initSerial() {
    if (this.port) {
      console.log('Serial port already initialized');
      return;
    }

    this.port = new SerialPort({ 
      path: 'COM11', 
      baudRate: 115200 
    });

    this.parser = this.port.pipe(new ReadlineParser({ delimiter: '\n' }));

    this.port.on('open', () => {
      console.log('✓ Serial port COM11 opened successfully');
    });

    this.port.on('error', (err) => {
      console.error('Serial port error:', err.message);
    });

    this.parser.on('data', (line) => {
      if (this.isRecording) {
        this.processSensorData(line);
      }
    });
  }

  // Функция начала записи
  async startRecording() {
    if (this.isRecording) {
      console.log('Recording is already in progress');
      return;
    }

    if (!this.isReady) {
      console.log('Database is not ready yet. Please wait...');
      return;
    }

    console.log('🚀 Starting data recording...');
    this.isRecording = true;
    
    // Инициализируем serial port если еще не инициализирован
    this.initSerial();
    
    // Запускаем периодическое сохранение данных
    this.saveInterval = setInterval(() => {
      this.saveLatestData();
    }, 1000); // Сохраняем каждую секунду

    console.log('✓ Recording started. Data will be saved to database every second.');
  }

  // Функция остановки записи
  stopRecording() {
    if (!this.isRecording) {
      console.log('No active recording to stop');
      return;
    }

    console.log('🛑 Stopping data recording...');
    this.isRecording = false;
    
    // Останавливаем интервал сохранения
    if (this.saveInterval) {
      clearInterval(this.saveInterval);
      this.saveInterval = null;
    }
    
    // Сохраняем последние данные перед остановкой
    this.saveLatestData();
    
    console.log('✓ Recording stopped successfully');
  }

  processSensorData(line) {
    if (!line || line.trim() === '') return;

    if (line.includes('Temp=')) {
      try {
        const data = {};
        const pairs = line.split(',');
        
        pairs.forEach(pair => {
          const [key, value] = pair.split('=');
          if (key && value) {
            data[key.trim()] = parseInt(value.trim(), 10);
          }
        });

        // Обновляем последние данные
        this.latestData = data;
        
        // Выводим в консоль
        console.log('📊 Data received:', data);
        
      } catch (error) {
        console.error('Parse error:', error.message);
      }
    }
  }

  async saveLatestData() {
    if (!this.isReady || !this.latestData) {
      return;
    }

    try {
      await this.db.addTelemetry({
        accX: this.latestData.AccX,
        accY: this.latestData.AccY,
        accZ: this.latestData.AccZ,
        gyroX: this.latestData.GyrX,
        gyroY: this.latestData.GyrY,
        gyroZ: this.latestData.GyrZ
      });
      
      console.log(`💾 Data saved to database at ${new Date().toLocaleTimeString()}`);
    } catch (error) {
      console.error('✗ Error saving to database:', error.message);
    }
  }

  // Метод для закрытия порта
  close() {
    this.stopRecording();
    if (this.port) {
      this.port.close();
      console.log('Serial port closed');
    }
  }
}

// Создаем экземпляр рекордера
const recorder = new SensorRecorder();

// Функция для демонстрации записи на 10 секунд
async function demoRecording() {
  console.log('🎬 Starting demo recording for 10 seconds...');
  
  // Начинаем запись
  await recorder.startRecording();
  
  // Ждем 10 секунд
  setTimeout(() => {
    // Останавливаем запись
    recorder.stopRecording();
    
    console.log('✅ Demo completed!');
    
    // Закрываем приложение через 2 секунды
    setTimeout(() => {
      console.log('Closing application...');
      recorder.close();
      process.exit(0);
    }, 2000);
    
  }, 10000); // 10 секунд
}

// Запускаем демо через 3 секунды (чтобы БД успела инициализироваться)
setTimeout(() => {
  demoRecording();
}, 3000);


// Обработка завершения приложения
process.on('SIGINT', () => {
  console.log('\n🛑 Received SIGINT. Shutting down...');
  recorder.close();
  process.exit(0);
});