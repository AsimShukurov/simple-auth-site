const registerForm = document.getElementById('registerForm');
const message = document.getElementById('message');

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const fullname = document.getElementById('fullname').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();

  message.textContent = '';
  message.style.color = 'red';

  if (!fullname || !email || !password) {
    message.textContent = 'Bütün sahələri doldurun.';
    return;
  }

  try {
    const response = await fetch('/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fullname, email, password }),
    });

    const data = await response.json();

    if (data.success) {
      message.style.color = 'green';
      message.textContent = data.message || 'Qeydiyyat uğurlu';

      registerForm.reset();

      setTimeout(() => {
        window.location.href = '/login.html';
      }, 1500);
    } else {
      message.style.color = 'red';
      message.textContent = data.message || 'Qeydiyyat alınmadı.';
    }
  } catch (error) {
    console.error('Register fetch error:', error);
    message.style.color = 'red';
    message.textContent = 'Serverə qoşulmaq olmadı.';
  }
});