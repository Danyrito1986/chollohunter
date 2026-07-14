// Motor de Notificaciones por Correo Electrónico (Fase 5)
const fs = require('fs');
const path = require('path');

// Configuración de Resend
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.FROM_EMAIL || 'onboarding@resend.dev'; // Remitente por defecto de Resend

/**
 * Genera la plantilla de correo en HTML responsivo y con diseño premium
 */
function getEmailHtmlTemplate(productTitle, productImage, currentPrice, targetPrice, buyLink) {
    const formattedCurrent = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(currentPrice);
    const formattedTarget = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(targetPrice);

    return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>¡Tu producto bajó de precio! - CholloHunter</title>
        <style>
            body {
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                background-color: #090d16;
                color: #e2e8f0;
                margin: 0;
                padding: 0;
                -webkit-font-smoothing: antialiased;
            }
            .container {
                max-width: 600px;
                margin: 40px auto;
                background-color: #111827;
                border: 1px solid #1f2937;
                border-radius: 16px;
                overflow: hidden;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
            }
            .header {
                background: linear-gradient(135deg, #ff4d24 0%, #8b5cf6 100%);
                padding: 30px 20px;
                text-align: center;
            }
            .header h1 {
                margin: 0;
                font-size: 24px;
                color: #ffffff;
                font-weight: 800;
                letter-spacing: -0.5px;
            }
            .content {
                padding: 40px 30px;
                text-align: center;
            }
            .product-badge {
                display: inline-block;
                background-color: rgba(255, 77, 36, 0.1);
                color: #ff4d24;
                padding: 6px 14px;
                border-radius: 50px;
                font-size: 12px;
                font-weight: 700;
                margin-bottom: 20px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            .product-image {
                width: 160px;
                height: 160px;
                object-fit: cover;
                border-radius: 12px;
                border: 1px solid #1f2937;
                margin: 0 auto 20px auto;
                display: block;
                background-color: #090d16;
            }
            .product-title {
                font-size: 18px;
                font-weight: 700;
                color: #ffffff;
                margin: 0 0 20px 0;
                line-height: 1.5;
            }
            .price-box {
                background-color: #1e293b;
                border: 1px solid #334155;
                border-radius: 12px;
                padding: 20px;
                display: flex;
                justify-content: space-around;
                align-items: center;
                max-width: 320px;
                margin: 0 auto 30px auto;
            }
            .price-item {
                text-align: center;
            }
            .price-label {
                font-size: 11px;
                color: #94a3b8;
                text-transform: uppercase;
                margin-bottom: 4px;
            }
            .price-val {
                font-size: 18px;
                font-weight: 800;
                color: #ff4d24;
            }
            .price-val.current {
                color: #10b981;
                font-size: 22px;
            }
            .btn-buy {
                display: inline-block;
                background: linear-gradient(135deg, #ff4d24 0%, #ff6b47 100%);
                color: #ffffff !important;
                text-decoration: none;
                padding: 14px 32px;
                border-radius: 8px;
                font-weight: 700;
                font-size: 15px;
                box-shadow: 0 4px 15px rgba(255, 77, 36, 0.4);
                transition: transform 0.2s ease;
            }
            .footer {
                padding: 30px;
                text-align: center;
                background-color: #0f172a;
                border-top: 1px solid #1e293b;
                font-size: 12px;
                color: #64748b;
                line-height: 1.6;
            }
            .footer a {
                color: #8b5cf6;
                text-decoration: none;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Chollo<span>Hunter</span></h1>
            </div>
            <div class="content">
                <span class="product-badge">📉 ¡Precio Mínimo Encontrado!</span>
                ${productImage ? `<img class="product-image" src="${productImage}" alt="${productTitle}">` : ''}
                <h2 class="product-title">${productTitle}</h2>
                
                <div class="price-box">
                    <div class="price-item">
                        <div class="price-label">Tu precio objetivo</div>
                        <div class="price-val">${formattedTarget}</div>
                    </div>
                    <div style="border-left: 1px solid #334155; height: 40px;"></div>
                    <div class="price-item">
                        <div class="price-label">Nuevo precio bajo</div>
                        <div class="price-val current">${formattedCurrent}</div>
                    </div>
                </div>
                
                <a href="${buyLink}" target="_blank" class="btn-buy">Ver Oferta y Comprar</a>
            </div>
            <div class="footer">
                <p>Recibiste este correo porque configuraste una alerta de precio en CholloHunter para este producto.</p>
                <p>&copy; 2026 CholloHunter. Todos los derechos reservados.<br>
                Participamos en programas de afiliados que nos permiten recibir pequeñas comisiones por compras recomendadas sin costo adicional para ti.</p>
            </div>
        </div>
    </body>
    </html>
    `;
}

/**
 * Envía un correo electrónico transaccional real mediante la API de Resend
 * o simula el envío localmente guardando el HTML si no hay clave API configurada.
 */
async function sendPriceAlertEmail(toEmail, productTitle, productImage, currentPrice, targetPrice, buyLink) {
    const subject = `📉 ¡Alerta de Precio! ${productTitle.substring(0, 30)}... bajó a ${new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(currentPrice)}`;
    const htmlContent = getEmailHtmlTemplate(productTitle, productImage, currentPrice, targetPrice, buyLink);

    // Si no está configurada la API real de Resend, usar el MOCK MAILER
    if (!RESEND_API_KEY || RESEND_API_KEY.includes('tu-key') || RESEND_API_KEY.startsWith('re_placeholder')) {
        const mockDir = path.join(process.cwd(), 'public', 'emails');
        if (!fs.existsSync(mockDir)) {
            fs.mkdirSync(mockDir, { recursive: true });
        }
        
        const fileName = `alert-${Date.now()}-${Math.floor(Math.random() * 1000)}.html`;
        const filePath = path.join(mockDir, fileName);
        fs.writeFileSync(filePath, htmlContent, 'utf8');

        console.log(`\n✉️  [MOCK MAILER] Correo virtual simulado con éxito:`);
        console.log(`   👉 Destinatario: ${toEmail}`);
        console.log(`   👉 Asunto: ${subject}`);
        console.log(`   👉 Vista Previa Local: http://localhost:3000/emails/${fileName}\n`);
        return { mock: true, filePath, previewUrl: `http://localhost:3000/emails/${fileName}` };
    }

    // Envío real con la API REST de Resend
    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: `CholloHunter <${FROM_EMAIL}>`,
                to: [toEmail],
                subject: subject,
                html: htmlContent
            })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Error desconocido al enviar correo vía Resend');
        }
        console.log(`📧 [Resend] Correo de alerta enviado con éxito a ${toEmail}. ID: ${data.id}`);
        return { success: true, id: data.id };
    } catch (err) {
        console.error("❌ [Resend] Fallo al enviar el correo real:", err.message);
        throw err;
    }
}

module.exports = {
    sendPriceAlertEmail
};
