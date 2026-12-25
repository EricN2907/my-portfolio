"use client";
import { zaloUrl } from "@/lib/zalo";
import TechIcon from "./TechIcon";

import { useState, useRef, type FormEvent } from "react";
import { useContent } from "./ContentProvider";
import TiltCard from "./TiltCard";
import WeatherWidget from "./WeatherWidget";

export default function Contact() {
  const {profile}=useContent();
  const [copied, setCopied] = useState(false);

  const [sending,setSending]=useState(false);
  const [notice,setNotice]=useState("");
  const requestId=useRef<string|null>(null);
  const busy=useRef(false);
  async function submitContact(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy.current)return;
    const form=event.currentTarget;const data=new FormData(form);
    if(!requestId.current)requestId.current=crypto.randomUUID();
    busy.current=true;setSending(true);setNotice("");
    try{
      const response=await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:data.get("Name"),email:data.get("Email"),message:data.get("Message"),website:data.get("website")||"",requestId:requestId.current})});
      if(!response.ok){setNotice(response.status===429?"Too many messages. Please try again in 15 minutes.":"Could not send. Your message is preserved; please retry or contact me by email.");return;}
      setNotice("Message received. Thank you for getting in touch!");form.reset();requestId.current=null;
    }catch{setNotice("Connection interrupted. You can safely try again.");}
    finally{busy.current=false;setSending(false);}
  }

  const copyEmail = () => {
    navigator.clipboard.writeText(profile.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section id="contact" className="contact-section reveal-on-scroll">
      <div className="section-header text-center">
        <span className="section-badge">
          <i className="fa-solid fa-comments"></i> Get In Touch
        </span>
        <h2 className="section-title">Get In Touch</h2>
        <p className="section-subtitle">
          Sẵn sàng kết nối, chia sẻ kinh nghiệm và đón nhận cơ hội gia nhập đội ngũ kỹ thuật phát triển.
        </p>
      </div>

      <div className="contact-grid-container">
        {/* Contact Info Cards */}
        <div className="contact-info-cards">
          <TiltCard className="contact-info-card-wrapper" maxTilt={6}>
            <div className="contact-info-card">
              <div className="info-icon">
                <i className="fa-solid fa-envelope"></i>
              </div>
              <div className="info-content">
                <h4>Email Address</h4>
                <p className="email-text">{profile.email}</p>
              </div>
              <button
                className="copy-btn"
                onClick={copyEmail}
                title="Copy email address"
                type="button"
              >
                <i className={`fa-solid ${copied ? "fa-check" : "fa-copy"}`}></i>
                <span>{copied ? "Copied!" : "Copy"}</span>
              </button>
            </div>
          </TiltCard>

          <TiltCard className="contact-info-card-wrapper" maxTilt={6}>
            <div className="contact-info-card">
              <div className="info-icon">
                <TechIcon name="zalo" />
              </div>
              <div className="info-content">
                <h4>Zalo</h4>
                <p className="phone-text">{profile.phone}</p>
              </div>
              <a href={zaloUrl(profile.phone)} target="_blank" rel="noopener noreferrer" className="call-link-btn" aria-label="Nhắn tin qua Zalo">
                <i className="fa-solid fa-arrow-up-right-from-square"></i>
              </a>
            </div>
          </TiltCard>

          <TiltCard className="contact-info-card-wrapper" maxTilt={6}>
            <div className="contact-info-card location-card">
              <div className="info-icon">
                <i className="fa-solid fa-location-dot"></i>
              </div>
              <div className="info-content">
                <h4>Location</h4>
                <p className="location-text">{profile.location}</p>
                <div style={{ marginTop: "6px" }}>
                  <WeatherWidget variant="compact" />
                </div>
              </div>
              <span className="location-status-badge">Available Worldwide</span>
            </div>
          </TiltCard>
        </div>

        {/* Contact Form */}
        <div className="contact-form-container">
          <form
            className="contact-form"
            onSubmit={submitContact}
            onChange={()=>{if(!busy.current)requestId.current=null;}}
            aria-busy={sending}
          >
            <div className="contact-trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <fieldset disabled={sending} className="contact-fields">
            <div className="input-group">
              <label htmlFor="name-input">Your Name</label>
              <input
                id="name-input"
                type="text"
                name="Name" maxLength={100}
                placeholder="Enter your name"
                required
              />
            </div>
            <div className="input-group">
              <label htmlFor="email-input">Email Address</label>
              <input
                id="email-input"
                type="email"
                name="Email" maxLength={254}
                placeholder="example@domain.com"
                required
              />
            </div>
            <div className="input-group">
              <label htmlFor="msg-input">Your Message</label>
              <textarea
                id="msg-input"
                name="Message" maxLength={5000} minLength={1}
                rows={5}
                placeholder="Tell me about your project, idea or inquiry..."
                required
              ></textarea>
            </div>
            <button type="submit" className="submit-btn form-submit-btn">
              <span>{sending ? "Sending..." : "Send Message"}</span>
              <i className="fa-solid fa-paper-plane" aria-hidden="true"></i>
            </button>
            </fieldset>
            <p role="status" aria-live="polite">{notice}</p>
          </form>
        </div>
      </div>
    </section>
  );
}
