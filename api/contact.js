const nodemailer = require('nodemailer');

function escapeHtml(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ success: false, message: 'Method Not Allowed' });
    }

    try {
        const { fullname, email, phone, subject, message } = req.body || {};

        if (!fullname || !email || !message) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in all required fields (Full Name, Email, and Message).'
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address.'
            });
        }

        const emailUser = process.env.EMAIL_USER || 'sajeeshalexander@gmail.com';
        const emailPass = process.env.EMAIL_PASS;

        if (!emailPass) {
            console.error('EMAIL_PASS environment variable is not configured.');
            return res.status(500).json({
                success: false,
                message: 'Server mail configuration error.'
            });
        }

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: emailUser,
                pass: emailPass
            }
        });

        const safeName = escapeHtml(fullname);
        const safeEmail = escapeHtml(email);
        const safePhone = escapeHtml(phone || 'Not provided');
        const safeSubject = escapeHtml(subject || 'New Portfolio Inquiry');
        const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

        // 1. Notification to Sajeesh
        const notificationMailOptions = {
            from: `"${safeName} (via Portfolio)" <${emailUser}>`,
            to: emailUser,
            replyTo: email,
            subject: `[Portfolio Contact] ${safeSubject} - from ${safeName}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0b061f; color: #ffffff; padding: 25px; border-radius: 12px; border: 1px solid #7b2cbf;">
                    <h2 style="color: #9d4edd; border-bottom: 2px solid #7b2cbf; padding-bottom: 10px; margin-top: 0;">New Message from Portfolio</h2>
                    
                    <table style="width: 100%; border-collapse: collapse; margin-top: 15px; color: #ffffff;">
                        <tr>
                            <td style="padding: 8px 0; color: #c77dff; font-weight: bold; width: 120px;">Name:</td>
                            <td style="padding: 8px 0;">${safeName}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px 0; color: #c77dff; font-weight: bold;">Email:</td>
                            <td style="padding: 8px 0;"><a href="mailto:${safeEmail}" style="color: #e0aaff; text-decoration: underline;">${safeEmail}</a></td>
                        </tr>
                        <tr>
                            <td style="padding: 8px 0; color: #c77dff; font-weight: bold;">Phone:</td>
                            <td style="padding: 8px 0;">${safePhone}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px 0; color: #c77dff; font-weight: bold;">Subject:</td>
                            <td style="padding: 8px 0;">${safeSubject}</td>
                        </tr>
                    </table>

                    <div style="margin-top: 20px; background-color: #160d38; padding: 15px; border-radius: 8px; border-left: 4px solid #9d4edd;">
                        <h4 style="margin: 0 0 10px 0; color: #c77dff;">Message:</h4>
                        <p style="margin: 0; line-height: 1.6; white-space: pre-wrap; color: #f0f0f0;">${safeMessage}</p>
                    </div>

                    <div style="margin-top: 25px; text-align: center;">
                        <a href="mailto:${safeEmail}?subject=Re: ${encodeURIComponent(subject || 'Portfolio Inquiry')}" 
                           style="display: inline-block; background: linear-gradient(135deg, #7b2cbf, #9d4edd); color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 25px; font-weight: bold;">
                           Reply to ${safeName}
                        </a>
                    </div>
                </div>
            `
        };

        // 2. Confirmation to Visitor
        const autoReplyMailOptions = {
            from: `"Sajeesh Alexandar" <${emailUser}>`,
            to: email,
            subject: `Thank you for contacting me, ${safeName}!`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0b061f; color: #ffffff; padding: 30px; border-radius: 12px; border: 1px solid #7b2cbf;">
                    <div style="text-align: center; margin-bottom: 20px;">
                        <h2 style="color: #9d4edd; margin: 0;">Sajeesh Alexandar</h2>
                        <p style="color: #c77dff; margin: 5px 0 0 0; font-size: 14px;">Web Developer & Designer</p>
                    </div>

                    <p style="font-size: 16px; line-height: 1.6; color: #f0f0f0;">Hi <strong>${safeName}</strong>,</p>

                    <p style="font-size: 15px; line-height: 1.6; color: #f0f0f0;">
                        Thank you for reaching out through my portfolio website! I have received your message regarding <em>"${safeSubject}"</em> and will review it and get back to you as soon as possible.
                    </p>

                    <div style="margin: 20px 0; background-color: #160d38; padding: 15px; border-radius: 8px; border-left: 4px solid #9d4edd;">
                        <p style="margin: 0 0 8px 0; font-size: 13px; color: #c77dff; font-weight: bold;">Summary of your message:</p>
                        <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #dddddd;">${safeMessage}</p>
                    </div>

                    <p style="font-size: 15px; line-height: 1.6; color: #f0f0f0;">
                        In the meantime, feel free to check out my latest work and connect with me on social platforms:
                    </p>

                    <div style="margin: 20px 0; text-align: center;">
                        <a href="https://github.com/Sajeeshalexandar" style="color: #c77dff; margin: 0 10px; text-decoration: none; font-weight: bold;">GitHub</a> |
                        <a href="https://www.linkedin.com/in/sajeeshalexandar/" style="color: #c77dff; margin: 0 10px; text-decoration: none; font-weight: bold;">LinkedIn</a> |
                        <a href="https://x.com/a_sajeesh69241" style="color: #c77dff; margin: 0 10px; text-decoration: none; font-weight: bold;">Twitter / X</a>
                    </div>

                    <hr style="border: none; border-top: 1px solid #2a1b4e; margin: 25px 0;">

                    <p style="font-size: 13px; color: #a0a0a0; text-align: center; margin: 0;">
                        Best regards,<br>
                        <strong style="color: #ffffff;">Sajeesh Alexandar</strong><br>
                        Web Developer<br>
                        <a href="mailto:${emailUser}" style="color: #9d4edd; text-decoration: none;">${emailUser}</a>
                    </p>
                </div>
            `
        };

        await transporter.sendMail(notificationMailOptions);

        try {
            await transporter.sendMail(autoReplyMailOptions);
        } catch (autoErr) {
            console.error('Auto-reply sending error:', autoErr);
        }

        return res.status(200).json({
            success: true,
            message: 'Thank you! Your message has been sent successfully. A confirmation email has also been sent to your inbox.'
        });
    } catch (err) {
        console.error('Contact API error:', err);
        return res.status(500).json({
            success: false,
            message: 'An error occurred while sending your message. Please try again later.'
        });
    }
};
