// Budget Planner App
class BudgetApp {
    constructor() {
        this.currentDate = new Date();
        this.transactions = [];
        this.recurringTransactions = [];
        this.categoryBudgets = {};
        this.searchQuery = '';
        this.categories = {
            expense: [
                { name: 'Food', icon: '🍽️', color: '#f97316' },
                { name: 'Transport', icon: '🚗', color: '#3b82f6' },
                { name: 'Shopping', icon: '🛍️', color: '#ec4899' },
                { name: 'Bills', icon: '💡', color: '#f59e0b' },
                { name: 'Entertainment', icon: '🎬', color: '#8b5cf6' },
                { name: 'Health', icon: '🏥', color: '#ef4444' },
                { name: 'Education', icon: '📚', color: '#10b981' },
                { name: 'Other', icon: '📦', color: '#6b7280' }
            ],
            income: [
                { name: 'Salary', icon: '💰', color: '#10b981' },
                { name: 'Freelance', icon: '💻', color: '#3b82f6' },
                { name: 'Sell', icon: '🏷️', color: '#8b5cf6' },
                { name: 'Investments', icon: '📈', color: '#f59e0b' },
                { name: 'Gifts', icon: '🎁', color: '#ec4899' },
                { name: 'Other', icon: '📦', color: '#6b7280' }
            ]
        };
        this.monthlyBudget = 0;
        this.filter = 'all';
        this.expenseChart = null;
        this.trendChart = null;
        this.darkMode = false;
        this.editingTransaction = null;
        this.currentUser = null;
        this.users = [];
        this.notifications = [];
        this.notificationPanelOpen = false;
        this.reminders = [];
        
        this.init();
    }

    init() {
        this.loadUsers();
        this.checkAuth();
        this.setupEventListeners();
        this.setupServiceWorker();
        
        if (this.currentUser) {
            this.loadData();
            this.loadNotifications();
            this.loadReminders();
            this.updateUI();
            this.updateNotificationBadge();
            this.checkBudgetAlerts();
            this.checkReminders();
        }
    }

    // Data Management
    loadUsers() {
        const saved = localStorage.getItem('budgetUsers');
        if (saved) {
            this.users = JSON.parse(saved);
        }
    }

    saveUsers() {
        localStorage.setItem('budgetUsers', JSON.stringify(this.users));
    }

    checkAuth() {
        const session = localStorage.getItem('budgetSession');
        if (session) {
            this.currentUser = JSON.parse(session);
            this.showMainApp();
        } else {
            this.showLoginScreen();
        }
    }

    login(email, password) {
        const user = this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (!user) {
            this.showAuthMessage('User not found. Please register first.', 'error');
            return false;
        }

        if (user.password !== this.hashPassword(password)) {
            this.showAuthMessage('Incorrect password.', 'error');
            return false;
        }

        this.currentUser = user;
        localStorage.setItem('budgetSession', JSON.stringify(user));
        this.showToast('Login successful!');
        document.getElementById('loginForm').reset();
        this.showMainApp();
        this.loadData();
        this.loadNotifications();
        this.loadReminders();
        this.updateUI();
        this.updateNotificationBadge();
        
        // Add welcome notification
        setTimeout(() => {
            this.addNotification(
                'Welcome back! 👋',
                `Good to see you again, ${user.name}! Your budget is ready.`,
                'success',
                '👋'
            );
            this.checkBudgetAlerts();
            this.checkReminders();
        }, 500);
        
        return true;
    }

    register(name, email, password) {
        if (this.users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
            this.showAuthMessage('Email already registered.', 'error');
            return false;
        }

        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            password: this.hashPassword(password),
            createdAt: new Date().toISOString()
        };

        this.users.push(newUser);
        this.saveUsers();
        this.currentUser = newUser;
        localStorage.setItem('budgetSession', JSON.stringify(newUser));
        this.showToast('Account created successfully!');
        document.getElementById('registerForm').reset();
        this.showMainApp();
        this.loadData();
        this.notifications = [];
        this.updateUI();
        this.updateNotificationBadge();
        
        // Add welcome notification for new users
        setTimeout(() => {
            this.addNotification(
                'Welcome to Budget Planner! 🎉',
                `Hi ${name}! Start by setting your monthly budget and adding your first transaction.`,
                'success',
                '🎉'
            );
        }, 500);
        
        return true;
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('budgetSession');
        this.transactions = [];
        this.recurringTransactions = [];
        this.categoryBudgets = {};
        this.monthlyBudget = 0;
        this.notifications = [];
        this.reminders = [];
        
        // Close notification panel if open
        if (this.notificationPanelOpen) {
            this.toggleNotificationPanel();
        }
        
        this.showLoginScreen();
        this.showToast('Logged out successfully.');
    }

    hashPassword(password) {
        // Simple hash for demo purposes (in production, use proper hashing)
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(36);
    }

    showLoginScreen() {
        document.getElementById('loginScreen').style.display = 'flex';
        document.getElementById('mainApp').style.display = 'none';
    }

    showMainApp() {
        document.getElementById('loginScreen').style.display = 'none';
        document.getElementById('mainApp').style.display = 'block';
    }

    showAuthMessage(message, type) {
        const messageEl = document.getElementById('authMessage');
        messageEl.textContent = message;
        messageEl.className = type;
        setTimeout(() => {
            messageEl.textContent = '';
            messageEl.className = '';
        }, 3000);
    }

    loadData() {
        if (!this.currentUser) return;
        
        const saved = localStorage.getItem(`budgetData_${this.currentUser.id}`);
        if (saved) {
            const data = JSON.parse(saved);
            this.transactions = data.transactions || [];
            this.recurringTransactions = data.recurringTransactions || [];
            this.categoryBudgets = data.categoryBudgets || {};
            this.monthlyBudget = data.monthlyBudget || 0;
            this.darkMode = data.darkMode !== undefined ? data.darkMode : window.matchMedia('(prefers-color-scheme: dark)').matches;
            if (data.categories) {
                if (data.categories.expense) {
                    this.categories.expense = data.categories.expense;
                }
                if (data.categories.income) {
                    this.categories.income = data.categories.income;
                }
            }
        } else {
            // Use system preference if no saved data
            this.darkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
        }
        this.applyDarkMode();
        this.generateRecurringTransactions();

        // Listen for system theme changes
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!localStorage.getItem(`budgetData_${this.currentUser?.id}`)) {
                this.darkMode = e.matches;
                this.applyDarkMode();
            }
        });
    }

    saveData() {
        if (!this.currentUser) return;
        
        const data = {
            transactions: this.transactions,
            recurringTransactions: this.recurringTransactions,
            categoryBudgets: this.categoryBudgets,
            monthlyBudget: this.monthlyBudget,
            darkMode: this.darkMode,
            categories: this.categories
        };
        localStorage.setItem(`budgetData_${this.currentUser.id}`, JSON.stringify(data));
    }

    // UI Updates
    updateUI() {
        this.updateMonthDisplay();
        this.updateSummary();
        this.updateBudgetProgress();
        this.updateTransactionsList();
        this.updateRecurringList();
        this.updateChart();
        this.updateTrendChart();
        this.updateCategoryBudgets();
    }

    updateMonthDisplay() {
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
        document.getElementById('currentMonth').textContent = 
            `${monthNames[this.currentDate.getMonth()]} ${this.currentDate.getFullYear()}`;
    }

    getMonthlyTransactions() {
        return this.transactions.filter(t => {
            const tDate = new Date(t.date);
            return tDate.getMonth() === this.currentDate.getMonth() &&
                   tDate.getFullYear() === this.currentDate.getFullYear();
        });
    }

    generateRecurringTransactions() {
        const today = new Date();
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        
        this.recurringTransactions.forEach(recurring => {
            const lastDate = new Date(recurring.lastGenerated || recurring.startDate);
            let nextDate = new Date(lastDate);
            
            // Calculate next occurrence
            switch (recurring.frequency) {
                case 'weekly':
                    nextDate.setDate(nextDate.getDate() + 7);
                    break;
                case 'monthly':
                    nextDate.setMonth(nextDate.getMonth() + 1);
                    break;
                case 'yearly':
                    nextDate.setFullYear(nextDate.getFullYear() + 1);
                    break;
            }
            
            // Generate transactions for all missed periods up to current month
            while (nextDate <= today) {
                const transaction = {
                    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                    type: recurring.type,
                    amount: recurring.amount,
                    description: recurring.description,
                    category: recurring.category,
                    date: nextDate.toISOString().split('T')[0],
                    isRecurring: true
                };
                
                this.transactions.push(transaction);
                recurring.lastGenerated = nextDate.toISOString();
                
                // Move to next period
                lastDate.setTime(nextDate.getTime());
                switch (recurring.frequency) {
                    case 'weekly':
                        nextDate.setDate(nextDate.getDate() + 7);
                        break;
                    case 'monthly':
                        nextDate.setMonth(nextDate.getMonth() + 1);
                        break;
                    case 'yearly':
                        nextDate.setFullYear(nextDate.getFullYear() + 1);
                        break;
                }
            }
        });
        
        this.saveData();
    }

    updateSummary() {
        const monthly = this.getMonthlyTransactions();
        const income = monthly
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        const expense = monthly
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        const balance = income - expense;

        document.getElementById('totalIncome').textContent = this.formatCurrency(income);
        document.getElementById('totalExpense').textContent = this.formatCurrency(expense);
        document.getElementById('totalBalance').textContent = this.formatCurrency(balance);

        const balanceCard = document.getElementById('balanceCard');
        balanceCard.classList.toggle('negative', balance < 0);
    }

    updateBudgetProgress() {
        const monthly = this.getMonthlyTransactions();
        const spent = monthly
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const progressSection = document.getElementById('budgetProgress');
        
        if (this.monthlyBudget <= 0) {
            progressSection.style.display = 'none';
            return;
        }
        
        progressSection.style.display = 'block';
        const percent = Math.min((spent / this.monthlyBudget) * 100, 100);
        
        document.getElementById('budgetPercent').textContent = `${Math.round(percent)}%`;
        document.getElementById('spentAmount').textContent = `Spent: ${this.formatCurrency(spent)}`;
        document.getElementById('budgetAmount').textContent = `Budget: ${this.formatCurrency(this.monthlyBudget)}`;
        
        const fill = document.getElementById('progressFill');
        fill.style.width = `${percent}%`;
        fill.className = 'progress-fill';
        
        if (percent >= 100) {
            fill.classList.add('danger');
        } else if (percent >= 80) {
            fill.classList.add('warning');
        }
    }

    updateTransactionsList() {
        const list = document.getElementById('transactionsList');
        const monthly = this.getMonthlyTransactions();
        
        let filtered = monthly;
        if (this.filter !== 'all') {
            filtered = monthly.filter(t => t.type === this.filter);
        }

        // Apply search filter
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(t => 
                t.description.toLowerCase().includes(query) ||
                t.category.toLowerCase().includes(query)
            );
        }

        // Sort by date descending
        filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (filtered.length === 0) {
            list.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📊</div>
                    <p>No transactions found</p>
                    <p>Add your first transaction below</p>
                </div>
            `;
            return;
        }

        list.innerHTML = filtered.map(t => this.createTransactionHTML(t)).join('');
    }

    createTransactionHTML(transaction) {
        const color = this.getCategoryColor(transaction.category);
        const icon = this.getCategoryIcon(transaction.category);
        
        return `
            <div class="transaction-item" data-id="${transaction.id}">
                <div class="transaction-icon" style="background: ${color}20; color: ${color}">
                    ${icon}
                </div>
                <div class="transaction-info">
                    <div class="transaction-title">${transaction.description} ${transaction.isRecurring ? '🔄' : ''}</div>
                    <div class="transaction-meta">
                        <span class="transaction-category">${transaction.category}</span>
                        <span>${this.formatDate(transaction.date)}</span>
                    </div>
                </div>
                <div class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'income' ? '+' : '-'}${this.formatCurrency(transaction.amount)}
                </div>
                <div class="transaction-actions">
                    <button class="edit-btn" onclick="app.editTransaction('${transaction.id}')">Edit</button>
                </div>
            </div>
        `;
    }

    getCategoryColor(categoryName) {
        // Generate consistent color based on category name
        const predefinedColors = {
            'Food': '#f97316',
            'Transport': '#3b82f6',
            'Shopping': '#ec4899',
            'Bills': '#f59e0b',
            'Entertainment': '#8b5cf6',
            'Health': '#ef4444',
            'Education': '#10b981',
            'Salary': '#10b981',
            'Freelance': '#3b82f6',
            'Sell': '#8b5cf6',
            'Investments': '#f59e0b',
            'Gifts': '#ec4899'
        };
        
        if (predefinedColors[categoryName]) {
            return predefinedColors[categoryName];
        }
        
        // Generate color from string hash
        let hash = 0;
        for (let i = 0; i < categoryName.length; i++) {
            hash = categoryName.charCodeAt(i) + ((hash << 5) - hash);
        }
        const hue = Math.abs(hash % 360);
        return `hsl(${hue}, 70%, 50%)`;
    }

    getCategoryIcon(categoryName) {
        const predefinedIcons = {
            'Food': '🍽️',
            'Transport': '🚗',
            'Shopping': '🛍️',
            'Bills': '💡',
            'Entertainment': '🎬',
            'Health': '🏥',
            'Education': '📚',
            'Salary': '💰',
            'Freelance': '💻',
            'Sell': '🏷️',
            'Investments': '📈',
            'Gifts': '🎁'
        };
        
        if (predefinedIcons[categoryName]) {
            return predefinedIcons[categoryName];
        }
        
        return '📦';
    }

    updateChart() {
        const canvas = document.getElementById('expenseChart');
        const monthly = this.getMonthlyTransactions();
        const expenses = monthly.filter(t => t.type === 'expense');

        if (expenses.length === 0) {
            canvas.style.display = 'none';
            return;
        }
        canvas.style.display = 'block';

        // Group by category
        const categoryTotals = {};
        expenses.forEach(t => {
            categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
        });

        const labels = Object.keys(categoryTotals);
        const data = Object.values(categoryTotals);
        const colors = labels.map(cat => this.getCategoryColor(cat));

        this.drawPieChart(canvas, labels, data, colors);
    }

    drawPieChart(canvas, labels, data, colors) {
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);

        const total = data.reduce((sum, val) => sum + val, 0);
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const radius = Math.min(centerX, centerY) - 40;

        ctx.clearRect(0, 0, rect.width, rect.height);

        let currentAngle = -Math.PI / 2;
        
        data.forEach((value, i) => {
            const sliceAngle = (value / total) * 2 * Math.PI;
            
            // Draw slice
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
            ctx.closePath();
            ctx.fillStyle = colors[i];
            ctx.fill();
            
            // Draw label if slice is large enough
            if (sliceAngle > 0.2) {
                const labelAngle = currentAngle + sliceAngle / 2;
                const labelX = centerX + Math.cos(labelAngle) * (radius * 0.7);
                const labelY = centerY + Math.sin(labelAngle) * (radius * 0.7);
                
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 12px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                const percent = Math.round((value / total) * 100);
                ctx.fillText(`${percent}%`, labelX, labelY);
            }
            
            currentAngle += sliceAngle;
        });

        // Draw legend
        let legendY = 10;
        const legendX = rect.width - 100;
        
        labels.forEach((label, i) => {
            ctx.fillStyle = colors[i];
            ctx.fillRect(legendX, legendY, 12, 12);
            
            ctx.fillStyle = getComputedStyle(document.body).color;
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(label, legendX + 18, legendY + 9);
            
            legendY += 18;
        });
    }

    // Transaction Management
    addTransaction(transaction) {
        transaction.id = Date.now().toString();
        transaction.amount = parseFloat(transaction.amount);
        this.transactions.push(transaction);
        this.saveData();
        this.updateUI();
        this.showToast('Transaction added successfully');
    }

    deleteTransaction(id) {
        if (confirm('Are you sure you want to delete this transaction?')) {
            this.transactions = this.transactions.filter(t => t.id !== id);
            this.saveData();
            this.updateUI();
            this.showToast('Transaction deleted');
        }
    }

    // Event Listeners
    setupEventListeners() {
        // Login/Register tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                const tab = e.target.dataset.tab;
                document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
                document.getElementById(`${tab}Form`).classList.add('active');
                
                // Clear auth message and reset other form
                const messageEl = document.getElementById('authMessage');
                messageEl.textContent = '';
                messageEl.className = '';
                
                // Reset the inactive form
                const otherForm = tab === 'login' ? 'registerForm' : 'loginForm';
                document.getElementById(otherForm).reset();
            });
        });

        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            this.login(email, password);
        });

        // Register form
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('registerName').value;
            const email = document.getElementById('registerEmail').value;
            const password = document.getElementById('registerPassword').value;
            const confirmPassword = document.getElementById('registerConfirmPassword').value;

            if (password !== confirmPassword) {
                this.showAuthMessage('Passwords do not match.', 'error');
                return;
            }

            if (password.length < 6) {
                this.showAuthMessage('Password must be at least 6 characters.', 'error');
                return;
            }

            this.register(name, email, password);
        });

        // Logout button
        document.getElementById('logoutBtn').addEventListener('click', () => {
            if (confirm('Are you sure you want to logout?')) {
                this.logout();
            }
        });

        // Notification system
        document.getElementById('notificationBtn').addEventListener('click', () => {
            this.toggleNotificationPanel();
        });

        document.getElementById('closeNotifications').addEventListener('click', () => {
            this.toggleNotificationPanel();
        });

        document.getElementById('markAllRead').addEventListener('click', () => {
            this.markAllNotificationsRead();
        });

        // Reminder system
        document.getElementById('addReminderBtn').addEventListener('click', () => {
            const title = document.getElementById('reminderTitle').value;
            const date = document.getElementById('reminderDate').value;
            if (this.addReminder(title, date)) {
                document.getElementById('reminderTitle').value = '';
                document.getElementById('reminderDate').value = '';
            }
        });

        // Month navigation
        document.getElementById('prevMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.updateUI();
        });

        document.getElementById('nextMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.updateUI();
        });

        // Dark mode toggle
        document.getElementById('darkModeBtn').addEventListener('click', () => {
            this.toggleDarkMode();
        });

        // Search
        document.getElementById('searchTransactions').addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            this.updateTransactionsList();
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.filter = e.target.dataset.filter;
                this.updateTransactionsList();
            });
        });

        // FAB - Add Transaction
        document.getElementById('addTransactionBtn').addEventListener('click', () => {
            this.editingTransaction = null;
            document.getElementById('transactionModal').querySelector('h3').textContent = 'Add Transaction';
            document.getElementById('transactionForm').reset();
            this.openTransactionModal();
        });

        // Transaction Modal
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeModal('transactionModal');
            this.editingTransaction = null;
        });

        // Recurring checkbox toggle
        document.getElementById('isRecurring').addEventListener('change', (e) => {
            document.getElementById('recurringOptions').style.display = e.target.checked ? 'block' : 'none';
        });

        document.getElementById('transactionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const transaction = {
                type: formData.get('type'),
                amount: formData.get('amount'),
                description: formData.get('description'),
                category: formData.get('category'),
                date: formData.get('date')
            };

            if (this.editingTransaction) {
                // Update existing transaction
                const index = this.transactions.findIndex(t => t.id === this.editingTransaction);
                if (index !== -1) {
                    this.transactions[index] = { ...this.transactions[index], ...transaction };
                    this.saveData();
                    this.updateUI();
                    this.showToast('Transaction updated');
                }
            } else {
                // Add new transaction
                this.addTransaction(transaction);

                // Add to recurring if checked
                if (formData.get('isRecurring')) {
                    this.recurringTransactions.push({
                        id: Date.now().toString(),
                        ...transaction,
                        frequency: formData.get('frequency'),
                        startDate: transaction.date,
                        lastGenerated: transaction.date
                    });
                    this.saveData();
                    this.updateRecurringList();
                }
            }

            this.closeModal('transactionModal');
            e.target.reset();
            document.getElementById('recurringOptions').style.display = 'none';
            this.editingTransaction = null;
        });

        // Add Recurring button
        document.getElementById('addRecurringBtn').addEventListener('click', () => {
            this.editingTransaction = null;
            document.getElementById('transactionModal').querySelector('h3').textContent = 'Add Recurring Transaction';
            document.getElementById('transactionForm').reset();
            document.getElementById('isRecurring').checked = true;
            document.getElementById('recurringOptions').style.display = 'block';
            this.openTransactionModal();
        });

        // Settings
        document.getElementById('settingsBtn').addEventListener('click', () => {
            this.openSettingsModal();
        });

        document.getElementById('closeSettings').addEventListener('click', () => {
            this.closeModal('settingsModal');
        });

        document.getElementById('settingsForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.monthlyBudget = parseFloat(document.getElementById('monthlyBudget').value) || 0;
            this.saveData();
            this.updateUI();
            this.closeModal('settingsModal');
            this.showToast('Settings saved');
        });

        // Add Category Budget
        document.getElementById('addCategoryBudgetBtn').addEventListener('click', () => {
            const category = document.getElementById('budgetCategorySelect').value;
            const amount = parseFloat(document.getElementById('categoryBudgetAmount').value);
            
            if (category && amount > 0) {
                this.categoryBudgets[category] = amount;
                this.saveData();
                this.updateCategoryBudgets();
                document.getElementById('categoryBudgetAmount').value = '';
                this.showToast('Category budget set');
            }
        });

        // Data Export/Import
        document.getElementById('exportData').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('exportCSV').addEventListener('click', () => {
            this.exportCSV();
        });

        document.getElementById('importDataBtn').addEventListener('click', () => {
            document.getElementById('importFile').click();
        });

        document.getElementById('importFile').addEventListener('change', (e) => {
            this.importData(e.target.files[0]);
        });

        document.getElementById('clearData').addEventListener('click', () => {
            if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
                localStorage.removeItem('budgetData');
                this.transactions = [];
                this.recurringTransactions = [];
                this.categoryBudgets = {};
                this.monthlyBudget = 0;
                this.updateUI();
                this.showToast('All data cleared');
            }
        });

        // Close modals on outside click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                    this.editingTransaction = null;
                }
            });
        });

        // Resize chart on window resize
        window.addEventListener('resize', () => {
            this.updateChart();
            this.updateTrendChart();
        });
    }

    openTransactionModal() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('date').value = today;
        document.getElementById('transactionModal').classList.add('active');
    }

    openSettingsModal() {
        document.getElementById('monthlyBudget').value = this.monthlyBudget || '';
        this.renderReminders();
        document.getElementById('settingsModal').classList.add('active');
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    }

    updateSettingsCategories() {
        const container = document.getElementById('categoriesList');
        const type = document.querySelector('input[name="type"]:checked')?.value || 'expense';
        const categories = this.categories[type] || [];
        
        container.innerHTML = categories.map((c, index) => `
            <div class="category-item">
                <div class="category-color" style="background: ${c.color}"></div>
                <span class="category-name">${c.icon} ${c.name}</span>
                ${index >= 5 ? `<button type="button" class="category-delete" onclick="app.deleteCategory('${type}', '${c.name}')">×</button>` : ''}
            </div>
        `).join('');
    }

    deleteCategory(type, name) {
        this.categories[type] = this.categories[type].filter(c => c.name !== name);
        this.saveData();
        this.updateSettingsCategories();
        this.showToast('Category deleted');
    }

    // Data Export/Import
    exportData() {
        const data = {
            transactions: this.transactions,
            monthlyBudget: this.monthlyBudget,
            categories: this.categories,
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `budget-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Data exported successfully');
    }

    importData(file) {
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (confirm(`Import ${data.transactions?.length || 0} transactions? This will merge with existing data.`)) {
                    if (data.transactions) {
                        this.transactions = [...this.transactions, ...data.transactions];
                    }
                    if (data.monthlyBudget) {
                        this.monthlyBudget = data.monthlyBudget;
                    }
                    if (data.categories) {
                        this.categories = { ...this.categories, ...data.categories };
                    }
                    
                    this.saveData();
                    this.updateUI();
                    this.showToast('Data imported successfully');
                }
            } catch (err) {
                this.showToast('Error importing data');
            }
        };
        reader.readAsText(file);
    }

    // Utilities
    formatCurrency(amount) {
        return '₹' + amount.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    formatDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    }

    showToast(message) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // Advanced Features
    updateRecurringList() {
        const list = document.getElementById('recurringList');
        
        if (this.recurringTransactions.length === 0) {
            list.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🔄</div>
                    <p>No recurring transactions</p>
                    <p>Set up automatic monthly expenses/income</p>
                </div>
            `;
            return;
        }

        list.innerHTML = this.recurringTransactions.map(r => `
            <div class="transaction-item">
                <div class="transaction-icon" style="background: ${this.getCategoryColor(r.category)}20; color: ${this.getCategoryColor(r.category)}">
                    ${this.getCategoryIcon(r.category)}
                </div>
                <div class="transaction-info">
                    <div class="transaction-title">${r.description}</div>
                    <div class="transaction-meta">
                        <span class="transaction-category">${r.category}</span>
                        <span>${r.frequency}</span>
                    </div>
                </div>
                <div class="transaction-amount ${r.type}">
                    ${r.type === 'income' ? '+' : '-'}${this.formatCurrency(r.amount)}
                </div>
            </div>
        `).join('');
    }

    updateTrendChart() {
        const canvas = document.getElementById('trendChart');
        const months = [];
        const incomeData = [];
        const expenseData = [];
        
        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const monthYear = date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
            months.push(monthYear);
            
            const monthTransactions = this.transactions.filter(t => {
                const tDate = new Date(t.date);
                return tDate.getMonth() === date.getMonth() && tDate.getFullYear() === date.getFullYear();
            });
            
            incomeData.push(monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0));
            expenseData.push(monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0));
        }

        if (incomeData.every(v => v === 0) && expenseData.every(v => v === 0)) {
            canvas.style.display = 'none';
            return;
        }
        canvas.style.display = 'block';

        this.drawBarChart(canvas, months, incomeData, expenseData);
    }

    drawBarChart(canvas, labels, incomeData, expenseData) {
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);

        ctx.clearRect(0, 0, rect.width, rect.height);

        const padding = 40;
        const chartWidth = rect.width - padding * 2;
        const chartHeight = rect.height - padding * 2;
        const barWidth = chartWidth / labels.length / 3;
        const maxValue = Math.max(...incomeData, ...expenseData) || 100;

        // Draw bars
        labels.forEach((label, i) => {
            const x = padding + (chartWidth / labels.length) * i;
            
            // Income bar
            const incomeHeight = (incomeData[i] / maxValue) * chartHeight;
            ctx.fillStyle = '#10b981';
            ctx.fillRect(x + barWidth * 0.2, rect.height - padding - incomeHeight, barWidth, incomeHeight);
            
            // Expense bar
            const expenseHeight = (expenseData[i] / maxValue) * chartHeight;
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(x + barWidth * 1.2, rect.height - padding - expenseHeight, barWidth, expenseHeight);
            
            // Labels
            ctx.fillStyle = getComputedStyle(document.body).color;
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(label, x + barWidth * 1.5, rect.height - padding + 15);
        });

        // Legend
        ctx.fillStyle = '#10b981';
        ctx.fillRect(rect.width - 100, 10, 12, 12);
        ctx.fillStyle = getComputedStyle(document.body).color;
        ctx.textAlign = 'left';
        ctx.fillText('Income', rect.width - 85, 20);
        
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(rect.width - 100, 28, 12, 12);
        ctx.fillStyle = getComputedStyle(document.body).color;
        ctx.fillText('Expense', rect.width - 85, 38);
    }

    updateCategoryBudgets() {
        const list = document.getElementById('categoryBudgetsList');
        const select = document.getElementById('budgetCategorySelect');
        
        // Get all unique categories from transactions
        const allCategories = [...new Set(this.transactions.map(t => t.category))];
        
        select.innerHTML = '<option value="">Select category</option>' +
            allCategories.map(c => `<option value="${c}">${c}</option>`).join('');

        if (Object.keys(this.categoryBudgets).length === 0) {
            list.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.875rem;">No category budgets set</p>';
            return;
        }

        const monthly = this.getMonthlyTransactions();
        const categorySpending = {};
        monthly.filter(t => t.type === 'expense').forEach(t => {
            categorySpending[t.category] = (categorySpending[t.category] || 0) + t.amount;
        });

        list.innerHTML = Object.entries(this.categoryBudgets).map(([category, limit]) => {
            const spent = categorySpending[category] || 0;
            const percent = Math.min((spent / limit) * 100, 100);
            const statusClass = percent >= 100 ? 'danger' : percent >= 80 ? 'warning' : '';
            
            return `
                <div class="category-budget-item">
                    <div class="category-budget-info">
                        <span>${category}</span>
                        <span>${this.formatCurrency(spent)} / ${this.formatCurrency(limit)}</span>
                    </div>
                    <div class="category-budget-progress">
                        <div class="category-budget-fill ${statusClass}" style="width: ${percent}%"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    applyDarkMode() {
        if (this.darkMode) {
            document.body.classList.add('dark');
            document.getElementById('darkModeBtn').textContent = '☀️';
        } else {
            document.body.classList.remove('dark');
            document.getElementById('darkModeBtn').textContent = '🌙';
        }
    }

    toggleDarkMode() {
        this.darkMode = !this.darkMode;
        this.applyDarkMode();
        this.saveData();
        this.updateChart();
        this.updateTrendChart();
    }

    editTransaction(id) {
        const transaction = this.transactions.find(t => t.id === id);
        if (!transaction) return;

        this.editingTransaction = id;
        document.getElementById('transactionModal').querySelector('h3').textContent = 'Edit Transaction';
        document.getElementById('amount').value = transaction.amount;
        document.getElementById('description').value = transaction.description;
        document.getElementById('category').value = transaction.category;
        document.getElementById('date').value = transaction.date;
        
        const typeRadios = document.querySelectorAll('input[name="type"]');
        typeRadios.forEach(r => {
            if (r.value === transaction.type) r.checked = true;
        });

        document.getElementById('transactionModal').classList.add('active');
    }

    deleteRecurring(id) {
        if (confirm('Delete this recurring transaction?')) {
            this.recurringTransactions = this.recurringTransactions.filter(r => r.id !== id);
            this.saveData();
            this.updateRecurringList();
            this.showToast('Recurring transaction deleted');
        }
    }

    deleteCategoryBudget(category) {
        delete this.categoryBudgets[category];
        this.saveData();
        this.updateCategoryBudgets();
        this.showToast('Category budget removed');
    }

    exportCSV() {
        const headers = ['Date', 'Type', 'Category', 'Description', 'Amount'];
        const rows = this.transactions.map(t => [
            t.date,
            t.type,
            t.category,
            `"${t.description}"`,
            t.amount
        ]);

        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `budget-export-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('CSV exported successfully');
    }

    // Reminder System
    addReminder(title, dateStr) {
        if (!title.trim() || !dateStr) {
            this.showToast('Please enter both title and date');
            return false;
        }

        const reminder = {
            id: Date.now().toString(),
            title: title.trim(),
            date: dateStr,
            notified: false,
            createdAt: new Date().toISOString()
        };

        this.reminders.push(reminder);
        this.reminders.sort((a, b) => new Date(a.date) - new Date(b.date));
        this.saveReminders();
        this.renderReminders();
        this.showToast('Reminder added!');
        return true;
    }

    deleteReminder(id) {
        this.reminders = this.reminders.filter(r => r.id !== id);
        this.saveReminders();
        this.renderReminders();
        this.showToast('Reminder deleted');
    }

    loadReminders() {
        if (!this.currentUser) return;
        const saved = localStorage.getItem(`reminders_${this.currentUser.id}`);
        if (saved) {
            this.reminders = JSON.parse(saved);
        }
    }

    saveReminders() {
        if (!this.currentUser) return;
        localStorage.setItem(`reminders_${this.currentUser.id}`, JSON.stringify(this.reminders));
    }

    renderReminders() {
        const list = document.getElementById('remindersList');
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (this.reminders.length === 0) {
            list.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.875rem; padding: 8px;">No reminders set</p>';
            return;
        }

        list.innerHTML = this.reminders.map(r => {
            const reminderDate = new Date(r.date);
            reminderDate.setHours(0, 0, 0, 0);
            const diffDays = Math.ceil((reminderDate - today) / (1000 * 60 * 60 * 24));
            
            let statusClass = '';
            let dateClass = '';
            let dateText = '';

            if (diffDays < 0) {
                dateText = 'Overdue';
                dateClass = 'due-today';
                statusClass = 'due-today';
            } else if (diffDays === 0) {
                dateText = 'Today!';
                dateClass = 'due-today';
                statusClass = 'due-today';
            } else if (diffDays <= 3) {
                dateText = `In ${diffDays} day${diffDays > 1 ? 's' : ''}`;
                dateClass = 'due-soon';
                statusClass = 'due-soon';
            } else {
                dateText = reminderDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            }

            return `
                <div class="reminder-item ${statusClass}" data-id="${r.id}">
                    <div class="reminder-info">
                        <span class="reminder-title">${r.title}</span>
                        <span class="reminder-date ${dateClass}">
                            📅 ${r.date} (${dateText})
                        </span>
                    </div>
                    <button class="reminder-delete" onclick="app.deleteReminder('${r.id}')">×</button>
                </div>
            `;
        }).join('');
    }

    checkReminders() {
        const today = new Date().toISOString().split('T')[0];
        const todayReminders = this.reminders.filter(r => r.date === today && !r.notified);

        todayReminders.forEach(r => {
            this.addNotification(
                '⏰ Reminder: ' + r.title,
                `Today is the day for: ${r.title}`,
                'warning',
                '⏰'
            );
            r.notified = true;
        });

        if (todayReminders.length > 0) {
            this.saveReminders();
        }
    }

    // Notification System
    addNotification(title, message, type = 'info', icon = '🔔') {
        const notification = {
            id: Date.now().toString(),
            title,
            message,
            type,
            icon,
            timestamp: new Date(),
            read: false
        };
        
        this.notifications.unshift(notification);
        this.saveNotifications();
        this.updateNotificationBadge();
        
        // Show toast for important notifications
        if (type === 'danger' || type === 'warning') {
            this.showToast(message);
        }
        
        return notification;
    }

    loadNotifications() {
        if (!this.currentUser) return;
        const saved = localStorage.getItem(`notifications_${this.currentUser.id}`);
        if (saved) {
            this.notifications = JSON.parse(saved).map(n => ({
                ...n,
                timestamp: new Date(n.timestamp)
            }));
        }
    }

    saveNotifications() {
        if (!this.currentUser) return;
        localStorage.setItem(`notifications_${this.currentUser.id}`, JSON.stringify(this.notifications));
    }

    updateNotificationBadge() {
        const unreadCount = this.notifications.filter(n => !n.read).length;
        const badge = document.getElementById('notificationBadge');
        if (badge) {
            badge.textContent = unreadCount;
            badge.style.display = unreadCount > 0 ? 'block' : 'none';
        }
    }

    renderNotifications() {
        const list = document.getElementById('notificationList');
        
        if (this.notifications.length === 0) {
            list.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🔔</div>
                    <p>No notifications</p>
                </div>
            `;
            return;
        }

        list.innerHTML = this.notifications.map(n => `
            <div class="notification-item ${n.type} ${n.read ? '' : 'unread'}" data-id="${n.id}">
                <div class="notification-icon-bg">
                    ${n.icon}
                </div>
                <div class="notification-content">
                    <div class="notification-title">${n.title}</div>
                    <div class="notification-message">${n.message}</div>
                    <div class="notification-time">${this.formatNotificationTime(n.timestamp)}</div>
                </div>
            </div>
        `).join('');

        // Add click handlers
        list.querySelectorAll('.notification-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.dataset.id;
                this.markNotificationRead(id);
            });
        });
    }

    formatNotificationTime(timestamp) {
        const now = new Date();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;
        return timestamp.toLocaleDateString();
    }

    markNotificationRead(id) {
        const notification = this.notifications.find(n => n.id === id);
        if (notification) {
            notification.read = true;
            this.saveNotifications();
            this.updateNotificationBadge();
            this.renderNotifications();
        }
    }

    markAllNotificationsRead() {
        this.notifications.forEach(n => n.read = true);
        this.saveNotifications();
        this.updateNotificationBadge();
        this.renderNotifications();
    }

    toggleNotificationPanel() {
        const panel = document.getElementById('notificationPanel');
        const overlay = document.querySelector('.notification-overlay');
        
        this.notificationPanelOpen = !this.notificationPanelOpen;
        
        if (this.notificationPanelOpen) {
            panel.classList.add('active');
            if (!overlay) {
                const newOverlay = document.createElement('div');
                newOverlay.className = 'notification-overlay';
                newOverlay.addEventListener('click', () => this.toggleNotificationPanel());
                document.body.appendChild(newOverlay);
                setTimeout(() => newOverlay.classList.add('active'), 10);
            }
            this.renderNotifications();
        } else {
            panel.classList.remove('active');
            if (overlay) {
                overlay.classList.remove('active');
                setTimeout(() => overlay.remove(), 300);
            }
        }
    }

    checkBudgetAlerts() {
        const monthly = this.getMonthlyTransactions();
        const expenses = monthly.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        
        // Overall budget alert
        if (this.monthlyBudget > 0) {
            const percentUsed = (expenses / this.monthlyBudget) * 100;
            
            if (percentUsed >= 100) {
                this.addNotification(
                    'Budget Exceeded! 💸',
                    `You've spent ${this.formatCurrency(expenses)}, which is over your ${this.formatCurrency(this.monthlyBudget)} budget.`,
                    'danger',
                    '💸'
                );
            } else if (percentUsed >= 80) {
                this.addNotification(
                    'Budget Warning ⚠️',
                    `You've used ${Math.round(percentUsed)}% of your monthly budget.`,
                    'warning',
                    '⚠️'
                );
            }
        }

        // Category budget alerts
        Object.entries(this.categoryBudgets).forEach(([category, limit]) => {
            const spent = monthly
                .filter(t => t.type === 'expense' && t.category === category)
                .reduce((sum, t) => sum + t.amount, 0);
            
            const percentUsed = (spent / limit) * 100;
            
            if (percentUsed >= 100) {
                this.addNotification(
                    `${category} Budget Exceeded`,
                    `You've spent ${this.formatCurrency(spent)} on ${category}, exceeding your ${this.formatCurrency(limit)} limit.`,
                    'danger',
                    '📊'
                );
            } else if (percentUsed >= 80) {
                this.addNotification(
                    `${category} Budget Warning`,
                    `You've used ${Math.round(percentUsed)}% of your ${category} budget.`,
                    'warning',
                    '📈'
                );
            }
        });
    }

    // Service Worker
    setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('sw.js')
                .then(reg => console.log('Service Worker registered'))
                .catch(err => console.log('Service Worker registration failed'));
        }
    }
}

// Initialize app
const app = new BudgetApp();
