const express = require('express');
const path = require('path');
const Database = require('./database');
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

const app = express();
const port = 3000;

// Настройка EJS
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Статические файлы
app.use(express.static('public'));
app.use(express.json());

// Инициализация рекордера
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

    try {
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
    } catch (error) {
      console.error('Error initializing serial port:', error.message);
    }
  }

  async startRecording() {
    if (this.isRecording) {
      throw new Error('Recording is already in progress');
    }

    if (!this.isReady) {
      throw new Error('Database is not ready yet');
    }

    console.log('🚀 Starting data recording...');
    this.isRecording = true;
    
    this.initSerial();
    
    // Частота 20 Гц (50 мс)
    this.saveInterval = setInterval(() => {
      this.saveLatestData();
    }, 50);

    console.log('✓ Recording started at 20 Hz');
  }

  stopRecording() {
    if (!this.isRecording) {
      throw new Error('No active recording to stop');
    }

    console.log('🛑 Stopping data recording...');
    this.isRecording = false;
    
    if (this.saveInterval) {
      clearInterval(this.saveInterval);
      this.saveInterval = null;
    }
    
    this.saveLatestData();
    
    console.log('✓ Recording stopped');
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

        this.latestData = data;
        console.log('📊 Data received:', data);
        
      } catch (error) {
        console.error('Parse error:', error.message);
      }
    }
  }

 async saveLatestData() {
  if (!this.isReady || !this.latestData) return;

  try {
    await this.db.addTelemetry({
      accX: this.latestData.AccX,
      accY: this.latestData.AccY,
      accZ: this.latestData.AccZ,
      gyroX: this.latestData.GyrX,
      gyroY: this.latestData.GyrY,
      gyroZ: this.latestData.GyrZ
    });
    
    console.log(`💾 Encrypted data saved to database at ${new Date().toLocaleTimeString()}`);
  } catch (error) {
    console.error('✗ Error saving encrypted data to database:', error.message);
  }
}

  // Получаем данные за N секунд ОТ ПОСЛЕДНЕЙ ЗАПИСИ
 async getDataByTimeFromLastRecord(seconds = 5) {
  if (!this.isReady) {
    throw new Error('Database not ready');
  }

  try {
    const data = await this.db.getTelemetryByTime(seconds);
    console.log(`📊 Found ${data.length} decrypted records for the last ${seconds} seconds`);
    return data;
  } catch (error) {
    console.error('Error getting decrypted data by time:', error);
    throw error;
  }
}


  // Получаем последние N записей
 async getRecentData(limit = 100) {
  if (!this.isReady) {
    throw new Error('Database not ready');
  }

  try {
    const data = await this.db.getRecentTelemetry(limit);
    return data;
  } catch (error) {
    console.error('Error getting recent decrypted data:', error);
    throw error;
  }
}

  async clearTable() {
    if (!this.isReady) {
      throw new Error('Database not ready');
    }

    try {
      const { Telemetry } = require('./models');
      await Telemetry.destroy({ where: {}, truncate: true });
      console.log('✓ Table cleared');
    } catch (error) {
      console.error('Error clearing table:', error);
      throw error;
    }
  }

  getStatus() {
    return {
      isRecording: this.isRecording,
      isReady: this.isReady,
      latestData: this.latestData
    };
  }
}

// Создаем экземпляр рекордера
const recorder = new SensorRecorder();

// Маршруты
app.get('/', (req, res) => {
  const status = recorder.getStatus();
  res.render('index', { 
    status: status
  });
});

app.post('/start-recording', async (req, res) => {
  try {
    await recorder.startRecording();
    res.json({ success: true, message: 'Recording started at 20 Hz' });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
});

app.post('/stop-recording', async (req, res) => {
  try {
    recorder.stopRecording();
    res.json({ success: true, message: 'Recording stopped' });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
});

// Обновленный маршрут - отсчет от последней записи
app.get('/data-by-time', async (req, res) => {
  try {
    const seconds = parseInt(req.query.seconds) || 5;
    const data = await recorder.getDataByTimeFromLastRecord(seconds);
    res.json({ 
      success: true, 
      data: data, 
      seconds: seconds,
      recordCount: data.length 
    });
  } catch (error) {
    res.json({ success: false, message: error.message, data: [] });
  }
});

// Старый маршрут для обратной совместимости
app.get('/recent-data', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const data = await recorder.getRecentData(limit);
    res.json({ success: true, data: data });
  } catch (error) {
    res.json({ success: false, message: error.message, data: [] });
  }
});

app.post('/clear-table', async (req, res) => {
  try {
    await recorder.clearTable();
    res.json({ success: true, message: 'Table cleared' });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
});

app.get('/status', (req, res) => {
  res.json(recorder.getStatus());
});

// Запуск сервера
app.listen(port, () => {
  console.log(`🌐 Server running at http://localhost:${port}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  recorder.stopRecording();
  process.exit(0);
});