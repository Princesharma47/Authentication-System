import nodemailer from "nodemailer";
import * as config from "../config/config.js";

// Create a reusable transporter using default SMTP transport
const transporter = nodemailer.createTransport({
    // You can use services like 'gmail' or provide explicit host/port
    service: 'gmail', 
    auth: {
        user: config.SMTP_USER,
        pass: config.SMTP_PASS
    }
});

/**
 * Send an email using nodemailer
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject
 * @param {string} text - Email plain text content
 * @returns {Promise<void>}
 */
export async function sendEmail(to, subject, text) {
    if (!config.SMTP_USER || !config.SMTP_PASS) {
        // Fallback for local testing without real email configured
        console.log("==========================================");
        console.log(`[MOCK EMAIL to ${to}]`);
        console.log(`Subject: ${subject}`);
        console.log(`Body: ${text}`);
        console.log("==========================================");
        return;
    }

    try {
        await transporter.sendMail({
            from: config.SMTP_USER,
            to,
            subject,
            text
        });
        console.log(`Email sent successfully to ${to}`);
    } catch (error) {
        console.error("Error sending email:", error);
        throw new Error("Failed to send email");
    }
}
