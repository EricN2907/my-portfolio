"use client";

import TiltCard from "./TiltCard";

interface ServiceItem {
  icon: string;
  title: string;
  description: string;
  tags: string[];
}

const services: ServiceItem[] = [
  {
    icon: "fa-solid fa-server",
    title: "API với .NET",
    description:
      "Mình tập viết API đăng nhập, kiểm tra dữ liệu đầu vào và phân quyền theo vai trò.",
    tags: ["C# / .NET", "Clean Architecture", "RESTful API", "SOLID"],
  },
  {
    icon: "fa-brands fa-aws",
    title: "Làm quen với AWS",
    description:
      "Trong dự án quản lý sinh viên, mình dùng API Gateway để gọi Lambda và lưu dữ liệu vào DynamoDB.",
    tags: ["AWS Lambda", "API Gateway", "DynamoDB", "Serverless"],
  },
  {
    icon: "fa-solid fa-database",
    title: "Cơ sở dữ liệu",
    description:
      "Mình học cách thiết kế bảng, viết truy vấn SQL và tìm hiểu khi nào nên dùng Redis để lưu đệm.",
    tags: ["PostgreSQL", "MongoDB", "Redis Cache", "Query Tuning"],
  },
  {
    icon: "fa-solid fa-shield-halved",
    title: "Kiểm thử và triển khai",
    description:
      "Mình dùng Docker để chạy ứng dụng trên máy và tập thiết lập GitHub Actions để kiểm thử khi đẩy code.",
    tags: ["Docker", "GitHub Actions", "CI/CD"],
  },
];

export default function Services() {
  return (
    <section id="services" className="services-section reveal-on-scroll">
      <div className="section-header text-center">
        <span className="section-badge">
          <i className="fa-solid fa-bolt"></i> Practice
        </span>
        <h2 className="section-title">What I’m Learning</h2>
        <p className="section-subtitle">
          Mình đang học cách làm một ứng dụng web, từ viết API và lưu dữ liệu đến đưa ứng dụng lên mạng.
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
