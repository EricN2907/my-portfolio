export function zaloUrl(phone: string) {
  const number = phone.replace(/\D/g, "").replace(/^84/, "0");
  return "https://zalo.me/" + number;
}
