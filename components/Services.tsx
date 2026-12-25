"use client";

import TiltCard from "./TiltCard";

interface ServiceItem {
  icon: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
}

const services: ServiceItem[] = [
  {
    icon: "fa-solid fa-server",
    title: "Backend & System Architecture",
    subtitle: "API Development",
    description:
      "Xây dựng REST API bằng .NET, tách logic nghiệp vụ khỏi phần lưu trữ dữ liệu theo Clean Architecture.",
    tags: ["C# / .NET", "Clean Architecture", "RESTful API", "SOLID"],
  },
  {
    icon: "fa-brands fa-aws",
    title: "Cloud & Serverless Solutions",
    subtitle: "Scalable Infrastructure",
    description:
      "Kết nối API Gateway với Lambda để xử lý yêu cầu, lưu dữ liệu trong DynamoDB và tệp trên S3.",
    tags: ["AWS Lambda", "API Gateway", "DynamoDB", "Serverless"],
  },
  {
    icon: "fa-solid fa-database",
    title: "Database Design & Optimization",
    subtitle: "Data Reliability & Speed",
    description:
      "Thiết kế dữ liệu quan hệ và NoSQL, viết truy vấn, tạo chỉ mục và lưu đệm bằng Redis.",
    tags: ["PostgreSQL", "MongoDB", "Redis Cache", "Query Tuning"],
  },
  {
    icon: "fa-solid fa-shield-halved",
    title: "Security, DevOps & CI/CD",
    subtitle: "Automated & Protected",
    description:
      "Đóng gói ứng dụng với Docker, chạy kiểm thử và triển khai qua GitHub Actions. Xác thực người dùng và kiểm tra quyền truy cập API.",
    tags: ["Docker", "CI/CD Actions", "JWT / OAuth2", "API Security"],
  },
];

export default function Services() {
  return (
    <section id="services" className="services-section reveal-on-scroll">
      <div className="section-header text-center">
        <span className="section-badge">
          <i className="fa-solid fa-bolt"></i> What I Do
        </span>
        <h2 className="section-title">Core Specializations</h2>
        <p className="section-subtitle">
          Giải pháp công nghệ chuyên sâu từ tầng kiến trúc Backend, cơ sở dữ liệu đến hạ tầng Cloud hiện đại.
        </p>
      </div>

      <div className="services-grid">
        {services.map((service, index) => (
          <TiltCard key={index} className="service-card-wrapper" maxTilt={6}>
            <div className="service-card">
              <div className="service-card-header">
                <div className="service-icon-box">
                  <i className={service.icon}></i>
                </div>
                <span className="service-index">0{index + 1}</span>
              </div>
              <h3 className="service-title">{service.title}</h3>
              <h4 className="service-subtitle">{service.subtitle}</h4>
              <p className="service-desc">{service.description}</p>
              <div className="service-tags">
                {service.tags.map((tag, tIdx) => (
                  <span key={tIdx} className="service-tag">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </TiltCard>
        ))}
      </div>
    </section>
  );
}
