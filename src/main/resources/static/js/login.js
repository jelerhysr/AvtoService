// Функции для работы с модальным окном
function openLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) {
        modal.classList.add('show');
        document.body.style.overflow = 'hidden'; // Блокируем прокрутку страницы
    }
}

function closeLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) {
        modal.classList.remove('show');
        modal.classList.remove('register-active');
        document.body.style.overflow = 'auto'; // Разблокируем прокрутку
        // Очищаем форму при закрытии
        const form = document.getElementById('loginForm');
        if (form) {
            form.reset();
        }
        const registerBlock = document.getElementById('registerBlock');
        if (registerBlock) {
            registerBlock.style.display = 'none';
        }
        const registerNameInput = document.getElementById('registerName');
        if (registerNameInput) {
            registerNameInput.value = '';
        }
        const registerPhoneInput = document.getElementById('registerPhone');
        if (registerPhoneInput) {
            registerPhoneInput.value = '';
        }
        const registerMessage = document.getElementById('registerMessage');
        if (registerMessage) {
            registerMessage.style.display = 'none';
            registerMessage.textContent = '';
            registerMessage.classList.remove('error');
        }
        const errorMessage = document.getElementById('errorMessage');
        if (errorMessage) {
            errorMessage.style.display = 'none';
            errorMessage.textContent = '';
        }
    }
}

// Закрытие модального окна при клике вне его
window.onclick = function(event) {
    const modal = document.getElementById('loginModal');
    if (event.target === modal) {
        closeLoginModal();
    }
}

// Закрытие модального окна по клавише Escape
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeLoginModal();
    }
});

// Обработка формы входа
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const errorMessage = document.getElementById('errorMessage');
    const registerToggle = document.getElementById('openRegister');
    const registerBlock = document.getElementById('registerBlock');
    const registerSubmit = document.getElementById('registerSubmit');
    const registerMessage = document.getElementById('registerMessage');
    const registerNameInput = document.getElementById('registerName');
    const registerPhoneInput = document.getElementById('registerPhone');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');

    if (registerToggle) {
        registerToggle.addEventListener('click', () => {
            const modal = document.getElementById('loginModal');
            if (modal) {
                modal.classList.add('register-active');
            }
            if (registerBlock) {
                registerBlock.style.display = 'flex';
            }
            if (registerMessage) {
                registerMessage.style.display = 'none';
                registerMessage.textContent = '';
                registerMessage.classList.remove('error');
            }
            if (registerNameInput) {
                registerNameInput.focus();
            }
        });
    }

    if (registerSubmit) {
            registerSubmit.addEventListener('click', () => {
                const fullName = (registerNameInput?.value || '').trim();
                const phone = (registerPhoneInput?.value || '').trim();

                if (!fullName || !phone) {
                    showRegisterMessage('Заполните ФИО и телефон', true);
                    return;
                }

                registerSubmit.disabled = true;
                registerSubmit.textContent = 'Регистрация...';

                fetch('/api/clients')
                .then(response => {
                    if (!response.ok) {
                        throw new Error('Ошибка загрузки клиентов');
                    }
                    return response.json();
                })
                .then(clients => {
                    const normalizedPhone = normalizePhone(phone);
                    const exists = (clients || []).some(client => {
                        return normalizePhone(client.phone || '') === normalizedPhone;
                    });

                    if (exists) {
                        throw new Error('Клиент с таким телефоном уже зарегистрирован');
                    }

                    const formattedPhone = formatPhone(normalizedPhone);
                    return fetch('/api/clients', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ fullName, phone: formattedPhone })
                    });
                })
                .then(response => {
                    if (!response.ok) {
                        return response.text().then(text => {
                            throw new Error(text || 'Ошибка регистрации');
                        });
                    }
                    return response.json();
                })
                .then(() => {
                    showRegisterMessage('Регистрация успешна. Пароль для входа: 12345', false);
                    if (usernameInput) {
                        usernameInput.value = phone;
                    }
                    if (passwordInput) {
                        passwordInput.value = '12345';
                    }
                    setTimeout(() => {
                        closeLoginModal();
                    }, 400);
                })
                .catch(error => {
                    showRegisterMessage(error.message || 'Ошибка регистрации', true);
                })
                .finally(() => {
                    registerSubmit.disabled = false;
                    registerSubmit.textContent = 'Зарегистрироваться';
                });
        });
    }

    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();

        // Скрываем предыдущие ошибки
        errorMessage.style.display = 'none';
        errorMessage.textContent = '';

        // Получаем данные формы
        const formData = new FormData(loginForm);
        const username = (formData.get('username') || '').trim();
        const password = (formData.get('password') || '').trim();

        // Валидация
        if (!username || !password) {
            showError('Пожалуйста, заполните все поля');
            return;
        }

        // Показываем индикатор загрузки
        const submitButton = loginForm.querySelector('.login-button');
        const originalText = submitButton.innerHTML;

        const isAdmin = username.toLowerCase() === 'admin' && password === 'admin';

        if (isAdmin) {
            submitButton.disabled = true;
            submitButton.innerHTML = '<span>Вход...</span>';
            setTimeout(() => {
                localStorage.setItem('adminAuth', '1');
                localStorage.removeItem('clientAuth');
                localStorage.removeItem('clientId');
                window.location.href = '/admin.html';
            }, 300);
            return;
        }

        if (password !== '12345') {
            showError('Неверный логин или пароль');
            submitButton.disabled = false;
            submitButton.innerHTML = originalText;
            return;
        }

        submitButton.disabled = true;
        submitButton.innerHTML = '<span>Вход...</span>';

        fetch('/api/clients')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Ошибка загрузки клиентов');
                }
                return response.json();
            })
            .then(clients => {
                const normalizedLogin = normalizePhone(username);
                const matchedClient = (clients || []).find(client => {
                    const clientPhone = normalizePhone(client.phone || '');
                    return clientPhone && clientPhone === normalizedLogin;
                });

                if (!matchedClient) {
                    throw new Error('Клиент не найден. Пожалуйста, зарегистрируйтесь.');
                }

                localStorage.setItem('clientAuth', '1');
                localStorage.setItem('clientId', String(matchedClient.clientId));
                localStorage.removeItem('adminAuth');
                window.location.href = '/client.html';
            })
            .catch(error => {
                const message = error.message || 'Не удалось войти';
                showError(message);
                if (message.toLowerCase().includes('зарегистр')) {
                    const modal = document.getElementById('loginModal');
                    if (modal) {
                        modal.classList.add('register-active');
                    }
                    if (registerBlock) {
                        registerBlock.style.display = 'flex';
                    }
                    if (registerPhoneInput) {
                        registerPhoneInput.value = username;
                    }
                }
                submitButton.disabled = false;
                submitButton.innerHTML = originalText;
            });

        // В случае ошибки:
        // showError('Неверный логин или пароль');
        // submitButton.disabled = false;
        // submitButton.innerHTML = originalText;
    });

    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
    }

    function showRegisterMessage(message, isError) {
        if (!registerMessage) return;
        registerMessage.textContent = message;
        registerMessage.style.display = 'block';
        registerMessage.classList.toggle('error', Boolean(isError));
    }

    function normalizePhone(value) {
        const digits = String(value || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.length === 10) return '7' + digits;
        if (digits.length === 11 && digits.startsWith('8')) return '7' + digits.slice(1);
        return digits;
    }

    function formatPhone(normalized) {
        const digits = String(normalized || '');
        if (digits.length !== 11) return normalized;
        const a = digits.slice(1, 4);
        const b = digits.slice(4, 7);
        const c = digits.slice(7, 9);
        const d = digits.slice(9, 11);
        return `+7-${a}-${b}-${c}-${d}`;
    }

    // Добавляем эффект при фокусе на полях
    const inputs = document.querySelectorAll('.form-input');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
        });

        input.addEventListener('blur', function() {
            this.parentElement.classList.remove('focused');
        });
    });
});

