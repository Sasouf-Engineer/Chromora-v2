package com.aistylist.aistylist.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import com.resend.Resend;
import com.resend.core.exception.ResendException;
import com.resend.services.emails.model.CreateEmailOptions;
import com.resend.services.emails.model.CreateEmailResponse;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class EmailService {

    private final Resend resendClient;
    private final String fromEmail;
    private final String frontendUrl;

    public EmailService(
        @Value("${resend.api.key}") String apiKey,
        @Value("${resend.from.email:noreply@chromora.com}") String fromEmail,
        @Value("${frontend.url:http://localhost:4200}") String frontendUrl
    ) {
        this.resendClient = new Resend(apiKey);
        this.fromEmail = fromEmail;
        this.frontendUrl = frontendUrl;
    }

    // ─── Generic send ─────────────────────────────────────────────────────────
    public void sendEmail(String to, String subject, String body) {
        sendHtml(to, subject, wrapInTemplate(subject, body.replace("\n", "<br>")));
    }

    // ─── Account verification ─────────────────────────────────────────────────
    public void sendVerificationEmail(String to, String username, String code) {
        String subject = "Verify your Chromora account";
        String verifyUrl = frontendUrl + "/validate?code=" + code + "&email=" + to;
        String verifyManuel =frontendUrl + "/validate?"+ "email=" + to;
        String html = wrapInTemplate(subject, """
            <h2 style="color:#fff;font-size:22px;margin-bottom:8px;">Welcome to Chromora, %s! 👋</h2>
            <p style="color:rgba(255,255,255,0.6);margin-bottom:24px;">
                You're one step away from unlocking your Instant AURA. Verify your email address using the button below.
            </p>
            <div style="text-align:center;margin:28px 0;">
                <a href="%s" style="background:linear-gradient(135deg,#7c3aed,#4f46e5);
                   color:#fff;text-decoration:none;padding:14px 32px;border-radius:12px;
                   font-size:16px;font-weight:600;display:inline-block;letter-spacing:0.5px;">
                    ✓ Verify my account
                </a>
            </div>
            <p style="color:rgba(255,255,255,0.4);font-size:13px;text-align:center;margin-bottom:8px;">
                Or enter this code manually at <a href="%s" style="color:#a78bfa;">%s/validate</a>:
            </p>
            <div style="text-align:center;margin:12px 0 24px;">
                <div style="background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.15);
                     display:inline-block;padding:14px 28px;border-radius:12px;font-size:26px;
                     font-weight:700;color:#fff;letter-spacing:8px;font-family:monospace;">
                    %s
                </div>
            </div>
            <p style="color:rgba(255,255,255,0.3);font-size:12px;text-align:center;">
                This link and code expire in 15 minutes. If you didn't create an account, ignore this email.
            </p>
            """.formatted(username, verifyUrl, verifyManuel, frontendUrl, code));
        sendHtml(to, subject, html);
    }

    // ─── Password reset ───────────────────────────────────────────────────────
    public void sendPasswordResetEmail(String to, String username, String code) {
        String subject = "Reset your Chromora password";
        String html = wrapInTemplate(subject, """
            <h2 style="color:#fff;font-size:22px;margin-bottom:8px;">Password Reset Request</h2>
            <p style="color:rgba(255,255,255,0.6);margin-bottom:24px;">
                Hi %s, we received a request to reset your Chromora password.
                Use the code below to set a new password.
            </p>
            <div style="text-align:center;margin:28px 0;">
                <div style="background:linear-gradient(135deg,#059669,#047857);display:inline-block;
                     padding:18px 36px;border-radius:14px;font-size:28px;font-weight:700;
                     color:#fff;letter-spacing:8px;font-family:monospace;">
                    %s
                </div>
            </div>
            <p style="color:rgba(255,255,255,0.4);font-size:13px;text-align:center;">
                This code expires in 15 minutes. If you didn't request this, your account is safe — just ignore this email.
            </p>
            """.formatted(username, code));
        sendHtml(to, subject, html);
    }

    // ─── Welcome after verification ───────────────────────────────────────────
    public void sendWelcomeEmail(String to, String username) {
        String subject = "You're in — Welcome to Chromora ✨";
        String html = wrapInTemplate(subject, """
            <h2 style="color:#fff;font-size:24px;margin-bottom:8px;">
                Your AURA is ready, %s ✨
            </h2>
            <p style="color:rgba(255,255,255,0.6);margin-bottom:20px;">
                Your Chromora account is now active. Start exploring AI-powered styling,
                discover brands, and unlock your personal fashion identity.
            </p>
            <div style="margin:24px 0;">
                <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);
                     border-radius:14px;padding:16px 20px;margin-bottom:10px;">
                    <span style="font-size:20px;">🛍️</span>
                    <strong style="color:#fff;margin-left:10px;">Shop the Look</strong>
                    <span style="color:rgba(255,255,255,0.4);font-size:13px;display:block;margin-left:32px;">
                        Free — Get real outfit recommendations from partner brands
                    </span>
                </div>
                <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);
                     border-radius:14px;padding:16px 20px;margin-bottom:10px;">
                    <span style="font-size:20px;">🧬</span>
                    <strong style="color:#fff;margin-left:10px;">Style DNA Quiz</strong>
                    <span style="color:rgba(255,255,255,0.4);font-size:13px;display:block;margin-left:32px;">
                        Free — Tell us your style for personalized results
                    </span>
                </div>
                <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);
                     border-radius:14px;padding:16px 20px;">
                    <span style="font-size:20px;">🌟</span>
                    <strong style="color:#fff;margin-left:10px;">Community & Contests</strong>
                    <span style="color:rgba(255,255,255,0.4);font-size:13px;display:block;margin-left:32px;">
                        Browse outfits, vote for your favorites, win prizes
                    </span>
                </div>
            </div>
            <div style="text-align:center;margin-top:28px;">
                <a href="%s" style="background:linear-gradient(135deg,#7c3aed,#4f46e5);
                   color:#fff;text-decoration:none;padding:14px 32px;border-radius:12px;
                   font-size:15px;font-weight:600;display:inline-block;">
                    Start exploring →
                </a>
            </div>
            """.formatted(username, frontendUrl));
        sendHtml(to, subject, html);
    }

    // ─── Upgrade confirmation ─────────────────────────────────────────────────
    public void sendUpgradeConfirmation(String to, String username, String planName) {
        String subject = "Welcome to Chromora " + planName + " ⚡";
        String html = wrapInTemplate(subject, """
            <h2 style="color:#fff;font-size:22px;margin-bottom:8px;">
                You're now on %s, %s! ⚡
            </h2>
            <p style="color:rgba(255,255,255,0.6);margin-bottom:20px;">
                Your plan has been activated. All your new features are available right now.
            </p>
            <p style="color:rgba(255,255,255,0.4);font-size:13px;margin-top:24px;">
                Questions? Reply to this email and we'll help you get the most out of Chromora.
            </p>
            """.formatted(planName, username));
        sendHtml(to, subject, html);
    }

    // ─── HTML wrapper ─────────────────────────────────────────────────────────
    private String wrapInTemplate(String subject, String body) {
        return """
            <!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
            <body style="margin:0;padding:0;background:#0c0a1a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="background:#0c0a1a;padding:40px 0;">
                <tr><td align="center">
                  <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%%;">

                    <!-- Header -->
                    <tr><td style="padding:0 0 24px;">
                      <div style="background:linear-gradient(135deg,#13102a,#1a1633);border:1px solid rgba(255,255,255,0.08);border-radius:20px;padding:24px 28px;">
                        <div style="display:flex;align-items:center;gap:12px;margin-bottom:28px;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:20px;">
                          <div style="width:40px;height:40px;background:linear-gradient(135deg,#7c3aed,#4f46e5);border-radius:12px;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:18px;">C</div>
                          <div>
                            <div style="color:#fff;font-weight:700;font-size:18px;">Chromora</div>
                            <div style="color:rgba(167,139,250,0.7);font-size:11px;letter-spacing:2px;">UNLOCK YOUR INSTANT AURA</div>
                          </div>
                        </div>
                        %s
                      </div>
                    </td></tr>

                    <!-- Footer -->
                    <tr><td style="padding:16px 0;text-align:center;">
                      <p style="color:rgba(255,255,255,0.2);font-size:12px;margin:0 0 6px;">
                        You're receiving this email because you have an account at Chromora.
                      </p>
                      <p style="color:rgba(255,255,255,0.15);font-size:11px;margin:0;">
                        © 2026 Chromora · <a href="mailto:hello@chromora.com" style="color:rgba(167,139,250,0.5);text-decoration:none;">hello@chromora.com</a>
                      </p>
                    </td></tr>

                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(body);
    }

    private void sendHtml(String to, String subject, String html) {
        try {
            CreateEmailOptions params = CreateEmailOptions.builder()
                .from("Chromora <" + fromEmail + ">")
                .to(to)
                .subject(subject)
                .html(html)
                .build();
            log.info("Sending email to: {} subject: {}", to, subject);
            CreateEmailResponse response = resendClient.emails().send(params);
            log.info("Email sent: {}", response.getId());
        } catch (ResendException e) {
            log.error("Failed to send email to {}: {}", to, e.getMessage(), e);
            throw new RuntimeException("Failed to send email: " + e.getMessage(), e);
        }
    }
}
