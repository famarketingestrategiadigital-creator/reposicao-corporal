(() => {
  'use strict';

  const config = window.LP_CONFIG || {};
  const form = document.getElementById('leadForm');
  const submitButton = document.getElementById('submitButton');
  const message = document.getElementById('formMessage');
  const successCard = document.getElementById('successCard');
  const whatsappButton = document.getElementById('whatsappButton');
  const phoneInput = document.getElementById('whatsapp');

  const isPlaceholder = (value) => !value || value.includes('COLE_AQUI');

  const maskPhone = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  };

  phoneInput.addEventListener('input', (event) => {
    event.target.value = maskPhone(event.target.value);
  });

  const getUTMs = () => {
    const params = new URLSearchParams(window.location.search);
    return {
      utm_source: params.get('utm_source') || '',
      utm_medium: params.get('utm_medium') || '',
      utm_campaign: params.get('utm_campaign') || '',
      utm_content: params.get('utm_content') || '',
      utm_term: params.get('utm_term') || ''
    };
  };

  const validate = () => {
    if (document.getElementById('empresa').value) return 'Não foi possível concluir o cadastro.';
    if (document.getElementById('nome').value.trim().length < 3) return 'Digite seu nome completo.';
    const phoneDigits = phoneInput.value.replace(/\D/g, '');
    if (phoneDigits.length < 10) return 'Digite um WhatsApp válido com DDD.';
    if (!document.getElementById('email').checkValidity()) return 'Digite um e-mail válido.';
    if (!document.getElementById('consentimento').checked) return 'Você precisa aceitar o consentimento para continuar.';
    return '';
  };

  const showMessage = (text, type = '') => {
    message.textContent = text;
    message.className = `form-message ${type}`.trim();
  };

  const unlockWhatsApp = () => {
    if (isPlaceholder(config.WHATSAPP_GROUP_URL)) {
      whatsappButton.href = '#';
      whatsappButton.addEventListener('click', (event) => {
        event.preventDefault();
        alert('Configure o link do grupo em config.js antes de publicar.');
      }, { once: true });
    } else {
      whatsappButton.href = config.WHATSAPP_GROUP_URL;
    }
    form.hidden = true;
    successCard.hidden = false;
    successCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const saveDemoLead = (payload) => {
    const leads = JSON.parse(localStorage.getItem('lp_demo_leads') || '[]');
    leads.push(payload);
    localStorage.setItem('lp_demo_leads', JSON.stringify(leads));
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showMessage('');

    const validationError = validate();
    if (validationError) {
      showMessage(validationError, 'error');
      return;
    }

    const utms = getUTMs();
    const payload = {
      timestamp: new Date().toISOString(),
      nome: document.getElementById('nome').value.trim(),
      whatsapp: phoneInput.value.trim(),
      email: document.getElementById('email').value.trim().toLowerCase(),
      origem: config.FORM_SOURCE || 'Landing Page',
      pagina: window.location.href,
      consentimento_lgpd: 'Sim',
      ...utms
    };

    submitButton.disabled = true;
    submitButton.querySelector('span').textContent = 'ENVIANDO SEUS DADOS...';

    try {
      if (config.DEMO_MODE || isPlaceholder(config.APPS_SCRIPT_URL)) {
        saveDemoLead(payload);
        await new Promise((resolve) => setTimeout(resolve, 700));
      } else {
        const response = await fetch(config.APPS_SCRIPT_URL, {
          method: 'POST',
          body: new URLSearchParams(payload)
        });
        if (!response.ok) throw new Error('Falha no envio');
        const data = await response.json().catch(() => ({ success: true }));
        if (data.success === false) throw new Error(data.message || 'Falha no cadastro');
      }

      showMessage('Cadastro realizado com sucesso!', 'success');
      unlockWhatsApp();
    } catch (error) {
      console.error(error);
      showMessage('Não foi possível concluir agora. Verifique sua conexão e tente novamente.', 'error');
    } finally {
      submitButton.disabled = false;
      submitButton.querySelector('span').textContent = 'QUERO ENTRAR NO GRUPO EXCLUSIVO';
    }
  });
})();
