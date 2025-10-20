class SensorApp {
    constructor() {
        this.charts = {};
        this.initEventListeners();
        this.startStatusPolling();
    }

    initEventListeners() {
        document.getElementById('startBtn').addEventListener('click', () => this.startRecording());
        document.getElementById('stopBtn').addEventListener('click', () => this.stopRecording());
        document.getElementById('showDataBtn').addEventListener('click', () => this.showDataByTime());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearTable());
        
        
        document.getElementById('timeInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.showDataByTime();
            }
        });
    }

    async startRecording() {
        try {
            const response = await fetch('/start-recording', { method: 'POST' });
            const result = await response.json();
            
            this.showMessage(result.message, result.success);
            if (result.success) {
                this.updateUI();
            }
        } catch (error) {
            this.showMessage('Error starting recording: ' + error.message, false);
        }
    }

    async stopRecording() {
        try {
            const response = await fetch('/stop-recording', { method: 'POST' });
            const result = await response.json();
            
            this.showMessage(result.message, result.success);
            if (result.success) {
                this.updateUI();
            }
        } catch (error) {
            this.showMessage('Error stopping recording: ' + error.message, false);
        }
    }

    async showDataByTime() {
        const timeInput = document.getElementById('timeInput');
        const seconds = parseInt(timeInput.value);
        
        if (isNaN(seconds) || seconds < 1) {
            this.showMessage('Пожалуйста, введите корректное количество секунд (от 1 до 3600)', false);
            return;
        }

        if (seconds > 3600) {
            this.showMessage('Максимальный интервал - 3600 секунд (1 час)', false);
            return;
        }

        try {
            const response = await fetch(`/data-by-time?seconds=${seconds}`);
            const result = await response.json();
            
            if (result.success) {
                this.displayCharts(result.data, seconds, result.recordCount);
            } else {
                this.showMessage(result.message, false);
            }
        } catch (error) {
            this.showMessage('Error fetching data: ' + error.message, false);
        }
    }

    async clearTable() {
        if (!confirm('Вы уверены, что хотите очистить всю таблицу?')) {
            return;
        }

        try {
            const response = await fetch('/clear-table', { method: 'POST' });
            const result = await response.json();
            
            this.showMessage(result.message, result.success);
            if (result.success) {
                this.clearCharts();
            }
        } catch (error) {
            this.showMessage('Error clearing table: ' + error.message, false);
        }
    }

    displayCharts(data, seconds, recordCount) {
        const container = document.getElementById('dataContainer');
        
        if (!data || data.length === 0) {
            container.innerHTML = '<p class="no-data">Нет данных за выбранный период</p>';
            return;
        }

        // Создаем контейнер для графиков
        container.innerHTML = `
            <div class="charts-container">
                <div class="time-info">
                    <h3>Данные за последние ${seconds} секунд (от последней записи)</h3>
                    <p>Показано ${recordCount} записей (${(recordCount / seconds).toFixed(1)} записей/сек)</p>
                    <p class="time-range">Временной диапазон: ${this.formatTimeRange(data)}</p>
                </div>
                <div class="chart-wrapper">
                    <h4>Акселерометр</h4>
                    <canvas id="accelChart" width="800" height="300"></canvas>
                </div>
                <div class="chart-wrapper">
                    <h4>Гироскоп</h4>
                    <canvas id="gyroChart" width="800" height="300"></canvas>
                </div>
                <div class="chart-controls">
                    <button id="exportDataBtn" class="btn btn-export">📥 Экспорт данных (CSV)</button>
                </div>
            </div>
        `;

        // Добавляем обработчик для экспорта
        document.getElementById('exportDataBtn').addEventListener('click', () => {
            this.exportToCSV(data, seconds);
        });

        // Подготавливаем и отображаем графики
        this.prepareAndRenderCharts(data, seconds);
    }

    formatTimeRange(data) {
        if (!data || data.length === 0) return '';
        
        const firstTime = new Date(data[0].time);
        const lastTime = new Date(data[data.length - 1].time);
        const duration = (lastTime - firstTime) / 1000;
        
        return `${firstTime.toLocaleTimeString()} - ${lastTime.toLocaleTimeString()} (${duration.toFixed(1)} сек)`;
    }

    prepareAndRenderCharts(data, seconds) {
        // Подготавливаем данные
        const labels = data.map(record => {
            const date = new Date(record.time);
            return date.toLocaleTimeString() + '.' + date.getMilliseconds().toString().padStart(3, '0');
        });

        const accelData = {
            accX: data.map(record => record.accX),
            accY: data.map(record => record.accY),
            accZ: data.map(record => record.accZ)
        };

        const gyroData = {
            gyroX: data.map(record => record.gyroX),
            gyroY: data.map(record => record.gyroY),
            gyroZ: data.map(record => record.gyroZ)
        };

        // Создаем графики
        this.createAccelerometerChart(labels, accelData, seconds);
        this.createGyroscopeChart(labels, gyroData, seconds);
    }

    createAccelerometerChart(labels, data, seconds) {
        const ctx = document.getElementById('accelChart').getContext('2d');
        
        if (this.charts.accelChart) {
            this.charts.accelChart.destroy();
        }

        this.charts.accelChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Acc X',
                        data: data.accX,
                        borderColor: 'rgb(255, 99, 132)',
                        backgroundColor: 'rgba(255, 99, 132, 0.1)',
                        tension: 0.1,
                        borderWidth: 2
                    },
                    {
                        label: 'Acc Y',
                        data: data.accY,
                        borderColor: 'rgb(54, 162, 235)',
                        backgroundColor: 'rgba(54, 162, 235, 0.1)',
                        tension: 0.1,
                        borderWidth: 2
                    },
                    {
                        label: 'Acc Z',
                        data: data.accZ,
                        borderColor: 'rgb(75, 192, 192)',
                        backgroundColor: 'rgba(75, 192, 192, 0.1)',
                        tension: 0.1,
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: `Акселерометр - данные за ${seconds} секунд от последней записи`
                    },
                    legend: {
                        display: true
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Время'
                        },
                        ticks: {
                            maxTicksLimit: 10,
                            callback: function(value, index, values) {
                                return index % Math.ceil(values.length / 10) === 0 ? this.getLabelForValue(value) : '';
                            }
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Значение'
                        }
                    }
                }
            }
        });
    }

    createGyroscopeChart(labels, data, seconds) {
        const ctx = document.getElementById('gyroChart').getContext('2d');
        
        if (this.charts.gyroChart) {
            this.charts.gyroChart.destroy();
        }

        this.charts.gyroChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Gyr X',
                        data: data.gyroX,
                        borderColor: 'rgb(255, 159, 64)',
                        backgroundColor: 'rgba(255, 159, 64, 0.1)',
                        tension: 0.1,
                        borderWidth: 2
                    },
                    {
                        label: 'Gyr Y',
                        data: data.gyroY,
                        borderColor: 'rgb(153, 102, 255)',
                        backgroundColor: 'rgba(153, 102, 255, 0.1)',
                        tension: 0.1,
                        borderWidth: 2
                    },
                    {
                        label: 'Gyr Z',
                        data: data.gyroZ,
                        borderColor: 'rgb(201, 203, 207)',
                        backgroundColor: 'rgba(201, 203, 207, 0.1)',
                        tension: 0.1,
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: `Гироскоп - данные за ${seconds} секунд от последней записи`
                    },
                    legend: {
                        display: true
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Время'
                        },
                        ticks: {
                            maxTicksLimit: 10,
                            callback: function(value, index, values) {
                                return index % Math.ceil(values.length / 10) === 0 ? this.getLabelForValue(value) : '';
                            }
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Значение'
                        }
                    }
                }
            }
        });
    }

    // Экспорт данных в CSV
    exportToCSV(data, seconds) {
        if (!data || data.length === 0) {
            this.showMessage('Нет данных для экспорта', false);
            return;
        }

        const headers = ['Time', 'AccX', 'AccY', 'AccZ', 'GyroX', 'GyroY', 'GyroZ'];
        const csvContent = [
            headers.join(','),
            ...data.map(record => [
                new Date(record.time).toISOString(),
                record.accX,
                record.accY,
                record.accZ,
                record.gyroX,
                record.gyroY,
                record.gyroZ
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sensor_data_${seconds}s_from_last_${new Date().toISOString().slice(0,19).replace(/:/g,'-')}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        
        this.showMessage(`Данные экспортированы в CSV (${data.length} записей)`, true);
    }

    clearCharts() {
        Object.values(this.charts).forEach(chart => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
        this.charts = {};
        
        document.getElementById('dataContainer').innerHTML = 
            '<p class="no-data">Выберите интервал времени и нажмите "Показать" для отображения данных</p>';
    }

    showMessage(message, isSuccess) {
        const existingMessages = document.querySelectorAll('.message');
        existingMessages.forEach(msg => msg.remove());

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isSuccess ? 'success' : 'error'}`;
        messageDiv.textContent = message;

        const header = document.querySelector('header');
        header.parentNode.insertBefore(messageDiv, header.nextSibling);

        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }

    async updateUI() {
        try {
            const response = await fetch('/status');
            const status = await response.json();

            document.getElementById('startBtn').disabled = status.isRecording || !status.isReady;
            document.getElementById('stopBtn').disabled = !status.isRecording;
        } catch (error) {
            console.error('Error updating UI:', error);
        }
    }

    startStatusPolling() {
        setInterval(() => {
            this.updateUI();
        }, 2000);
    }
}

// Инициализация приложения когда DOM загружен
document.addEventListener('DOMContentLoaded', () => {
    new SensorApp();
});