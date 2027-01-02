import { pageMeta } from "@/lib/seo";
import { AnalyticsPreference } from "@/components/traffic-tracker";
import Link from "next/link";
import { notFound } from "next/navigation";

type PolicySection = {
  heading: string;
  content?: string;
  points?: string[];
};

type Policy = {
  title: string;
  intro: string;
  sections: PolicySection[];
};

const policies: Record<string, Policy> = {
  privacy: {
    title: "Privacy Policy",
    intro:
      'Welcome to Bhavyta.com ("we", "our", or "us"). Your privacy is important to us. This Privacy Policy explains how we collect, use, share, and protect your personal information when you visit or shop through our website.',
    sections: [
      {
        heading: "1. Information We Collect",
        content:
          "We may collect personal and non-personal information when you use our website and services, including:",
        points: [
          "Full name and email address.",
          "Mobile number and shipping or billing address.",
          "Payment transaction details processed through third-party payment gateways.",
          "Browsing activity, device information, IP address, and cookies.",
          "Order history and customer support communications.",
        ],
      },
      {
        heading: "2. How We Use Your Information",
        content: "We use your information for the following purposes:",
        points: [
          "To process, confirm, and fulfil your orders.",
          "To verify your identity and provide account access.",
          "To arrange shipping and delivery.",
          "To provide customer support and resolve complaints.",
          "To improve our website, products, and shopping experience.",
          "To send promotional offers and updates where you have opted in.",
          "To maintain website security and prevent fraudulent activities.",
        ],
      },
      {
        heading: "3. Sharing Your Information",
        content:
          "We do not sell or rent your personal information. We may share relevant information with trusted third parties when necessary, including:",
        points: [
          "Payment processors for secure transaction processing.",
          "Shipping and logistics partners for order delivery.",
          "Technology and hosting providers for website operations.",
          "Legal or government authorities when required by applicable law.",
        ],
      },
      {
        heading: "4. Cookies and Tracking",
        content:
          "We may use cookies and similar technologies to maintain your shopping session, remember preferences, improve website functionality, and understand website usage. You can manage cookies through your browser settings.",
      },
      {
        heading: "5. Data Security",
        content:
          "We take reasonable technical and organizational measures to protect your personal information against unauthorized access, misuse, alteration, or disclosure. Payment information is handled by our payment service providers according to their security practices.",
      },
      {
        heading: "6. Your Privacy Rights",
        content: "Subject to applicable laws, you may:",
        points: [
          "Request access to your personal information.",
          "Request correction of inaccurate information.",
          "Request deletion of personal information where applicable.",
          "Withdraw consent for promotional communications.",
          "Ask how your personal information is being used.",
        ],
      },
      {
        heading: "7. Contact Information",
        content: "For privacy-related questions or requests, contact us:",
        points: [
          "Email: contact@bhavyta.com",
          "Phone / WhatsApp: +91 72020 10199",
          "Address: Sisilia Complex, Mota Varachha, Surat, Gujarat - 394101, India",
          "Contact Person: Maulik Vastarpara",
        ],
      },
      {
        heading: "8. Jurisdiction",
        content:
          "This Privacy Policy is governed by the applicable laws of India. Any disputes shall be subject to the jurisdiction of the competent courts in Surat, Gujarat, India, subject to applicable law.",
      },
    ],
  },

  terms: {
    title: "Terms & Conditions",
    intro:
      "Welcome to Bhavyta Enterprises. By accessing or purchasing from Bhavyta.com, you agree to the following Terms and Conditions. Please read them carefully before using our website.",
    sections: [
      {
        heading: "1. Website Usage",
        content:
          "You agree to use our website only for lawful purposes. You must provide accurate information when creating an account, placing orders, and communicating with us.",
      },
      {
        heading: "2. Products and Availability",
        content:
          "We aim to display accurate product descriptions, images, prices, and availability. However, product availability, specifications, and presentation may change without prior notice.",
      },
      {
        heading: "3. Pricing and Payments",
        content:
          "All prices and applicable charges will be displayed during checkout. We reserve the right to correct pricing errors and cancel affected orders where necessary, with appropriate communication and refunds where applicable.",
      },
      {
        heading: "4. Orders and Confirmation",
        content:
          "An order is subject to acceptance and availability. We may contact you if additional information is required or if an order cannot be fulfilled.",
      },
      {
        heading: "5. Delivery",
        content:
          "Delivery timelines are estimates and may vary depending on location, courier availability, and other circumstances. Shipping charges, where applicable, will be shown during checkout.",
      },
      {
        heading: "6. Returns and Refunds",
        content:
          "All return, replacement, and refund requests are governed by our Return, Replacement & Refund Policy. Please review the policy before placing an order.",
      },
      {
        heading: "7. Account Security",
        content:
          "You are responsible for maintaining the confidentiality of your verification codes and account access. Never share your OTP with anyone.",
      },
      {
        heading: "8. Intellectual Property",
        content:
          "All website content, including logos, text, graphics, images, and design elements, belongs to Bhavyta Enterprises or its respective owners and may not be used without permission.",
      },
      {
        heading: "9. Limitation of Liability",
        content:
          "To the extent permitted by applicable law, Bhavyta Enterprises shall not be liable for indirect or consequential losses arising from website interruptions or circumstances beyond our reasonable control. Nothing in these terms limits rights that cannot legally be excluded.",
      },
      {
        heading: "10. Changes to Terms",
        content:
          "We may update these Terms and Conditions from time to time. Updated terms will be published on this page.",
      },
      {
        heading: "11. Contact Us",
        content:
          "For questions regarding these terms, email contact@bhavyta.com or WhatsApp +91 72020 10199.",
      },
    ],
  },

  shipping: {
    title: "Shipping & Delivery Policy",
    intro:
      "At Bhavyta Enterprises, we aim to make your shopping experience convenient and reliable. This policy explains how we process and deliver your orders.",
    sections: [
      {
        heading: "1. Shipping Address",
        content:
          "Please provide your complete and accurate Indian delivery address during checkout, including your name, mobile number, house or flat number, street, landmark, and PIN code.",
      },
      {
        heading: "2. Order Processing",
        content:
          "Orders are processed after successful order confirmation and payment verification, where applicable. Processing time may vary depending on product availability and order volume.",
      },
      {
        heading: "3. Delivery Charges",
        content:
          "Applicable shipping and delivery charges will be displayed in your order summary before you place your order.",
      },
      {
        heading: "4. Delivery Timelines",
        content:
          "Estimated delivery timelines may vary depending on your location, courier partner, product availability, and unforeseen circumstances.",
      },
      {
        heading: "5. Order Tracking",
        content:
          "Where tracking information is available, you can view your order status and tracking details through the My Orders section of your account.",
      },
      {
        heading: "6. Delivery Issues",
        content:
          "If your order is delayed, damaged, or marked as delivered but not received, please contact our support team with your order number.",
      },
      {
        heading: "7. Incorrect Address",
        content:
          "Please verify your address before placing an order. Contact our support team as soon as possible if you notice an error. Address changes may not be possible after dispatch.",
      },
      {
        heading: "8. Contact Support",
        content: "Email: contact@bhavyta.com | WhatsApp: +91 72020 10199.",
      },
    ],
  },

  returns: {
    title: "Return, Replacement & Refund Policy",
    intro:
      "At Bhavyta, your satisfaction is our top priority. We understand that sometimes a product may not meet your expectations or arrive in perfect condition. We have created this policy to explain how to request a return, replacement, or refund.",
    sections: [
      {
        heading: "1. Return Policy",
        content: "We accept return requests under the following conditions:",
        points: [
          "You must inform us within 3 days of delivery about your return request.",
          "Items must be returned within 7-10 days of delivery, subject to our instructions.",
          "Products must be unused, in their original condition, and with original packaging, where applicable.",
          "Clearance, final sale, and perishable products may be non-returnable. Applicable exclusions will be mentioned on the product page.",
        ],
      },
      {
        heading: "2. Important Return Requirements",
        content:
          "A parcel opening video is mandatory for return or damage-related claims. Please record the opening of your parcel clearly, showing the package and product. Claims without the required opening video may not be accepted, subject to applicable consumer rights.",
        points: [
          "Return shipping costs are the customer's responsibility unless the product is defective, damaged, or incorrect.",
          "Contact us with your order number and product details before sending an item back.",
        ],
      },
      {
        heading: "3. Replacement Policy",
        content:
          "If your product arrives damaged, defective, or incorrect, you can request a replacement at no additional cost. You must report the issue within 24 hours of delivery through WhatsApp at +91 72020 10199.",
        points: [
          "Your order number.",
          "A brief description of the issue.",
          "Parcel opening video.",
          "Photographs of the damaged or incorrect product, where applicable.",
        ],
      },
      {
        heading: "4. Refund Policy",
        content: "Refunds are available under the following conditions:",
        points: [
          "For eligible returns, refunds will be processed after the returned product is received and inspected.",
          "Refunds will generally be issued to the original payment method.",
          "Please allow 5-7 business days after refund processing for the amount to appear in your account. Actual timelines may depend on your payment provider.",
          "For damaged, defective, or incorrect products, you may request a refund instead of a replacement.",
        ],
      },
      {
        heading: "5. Non-Returnable and Non-Refundable Items",
        content:
          "The following items may not be eligible for return or refund, subject to applicable consumer laws:",
        points: [
          "Clearance and final sale products.",
          "Perishable goods, including food items.",
          "Gift cards.",
          "Products damaged due to misuse or negligence.",
          "Products returned without original parts or accessories.",
          "Products that do not meet the stated return conditions.",
        ],
      },
      {
        heading: "6. Return Shipping Information",
        content:
          "Customers are responsible for return shipping costs unless the return is due to a defective, damaged, or incorrect product.",
        points: [
          "Return Address: Bhavyta.com, Sisilia Complex, Mota Varachha, Surat, Gujarat - 394101, India.",
          "Warehouse Receiving Contact: +91 72020 10199.",
          "Please contact customer support before shipping a return. The warehouse receiving number is not intended for return enquiries.",
        ],
      },
      {
        heading: "7. How to Request a Return or Replacement",
        content:
          "WhatsApp us at +91 72020 10199 with your order number, product details, and reason for the request. Our customer service team will review your request and provide the next steps.",
      },
      {
        heading: "8. Our Commitment",
        content:
          "We appreciate your trust in Bhavyta and strive to provide a fair, transparent, and convenient shopping experience.",
      },
    ],
  },

  security: {
    title: "Payment & Security Policy",
    intro:
      "At Bhavyta, your security is important to us. We aim to provide a safe shopping experience by using secure payment processing and reasonable measures to protect your personal and transaction information.",
    sections: [
      {
        heading: "1. Secure Payment Gateway",
        content:
          "Payments made through our website are processed through the payment methods and payment service providers made available at checkout. These providers apply their own security measures to protect transaction information.",
      },
      {
        heading: "2. SSL Encryption",
        content:
          "We use secure HTTPS connections to help protect information transmitted between your browser and our website. Always verify that you are visiting the official Bhavyta.com website before entering personal or payment information.",
      },
      {
        heading: "3. Available Payment Methods",
        content:
          "Depending on availability, the payment methods displayed at checkout may include:",
        points: [
          "Credit and debit cards.",
          "UPI payments.",
          "Net banking.",
          "Wallet payments.",
          "Other payment methods supported by our payment provider.",
        ],
      },
      {
        heading: "4. Payment Information",
        content:
          "Sensitive payment information is processed by the relevant payment service provider. We do not intend to store full card details on our website servers. Payment processing is subject to the security and privacy policies of the respective providers.",
      },
      {
        heading: "5. Transaction Safety",
        content:
          "Please do not share your OTP, passwords, card PIN, or other confidential payment credentials with anyone, including people claiming to represent Bhavyta.",
      },
      {
        heading: "6. Payment Issues",
        content:
          "If an amount has been deducted but your order has not been confirmed, please contact our support team with your transaction reference and order details.",
      },
      {
        heading: "7. Contact Support",
        content:
          "For payment-related questions, contact us through WhatsApp at +91 72020 10199 or email contact@bhavyta.com.",
      },
    ],
  },

  grievance: {
    title: "Grievance Redressal Policy",
    intro:
      "At Bhavyta Enterprises, customer satisfaction is our priority. We are committed to addressing customer concerns and complaints through a fair, transparent, and timely grievance redressal process.",
    sections: [
      {
        heading: "1. Purpose",
        content: "This policy aims to:",
        points: [
          "Provide a structured process for addressing customer grievances.",
          "Ensure complaints are handled fairly and efficiently.",
          "Maintain transparency and accountability.",
          "Improve our services through customer feedback.",
        ],
      },
      {
        heading: "2. Scope",
        content: "Customers can raise concerns relating to:",
        points: [
          "Order processing and delivery.",
          "Product quality, defects, or incorrect products.",
          "Payment issues and refunds.",
          "Website functionality and account access.",
          "Returns, replacements, and customer support.",
          "Any other concerns related to our services.",
        ],
      },
      {
        heading: "3. How to Raise a Grievance",
        content: "You can contact us through the following channels:",
        points: [
          "Email: contact@bhavyta.com. Include your name, contact details, order number, and complaint description.",
          "WhatsApp: +91 72020 10199. Available Monday to Saturday, 9:30 AM to 6:00 PM, except public holidays.",
          "Contact Form: Submit your complaint through the Contact Us page on our website.",
        ],
      },
      {
        heading: "4. Grievance Handling Process",
        points: [
          "Acknowledgement: We aim to acknowledge grievances within 24 hours of receipt.",
          "Resolution: Our team aims to investigate and resolve complaints within 1-3 business days.",
          "Updates: If additional time is required, we will inform you about the progress.",
          "Closure: Once resolved, we will communicate the outcome through email or phone.",
        ],
      },
      {
        heading: "5. Escalation Process",
        content:
          "If you are not satisfied with the initial resolution, you may escalate your complaint to our Grievance Redressal Officer.",
        points: [
          "Name: Maulik Vastapara",
          "WhatsApp: +91 90 4155 4155",
          "Email: contact@bhavyta.com",
          "Expected response: Within 5 business days of escalation.",
        ],
      },
      {
        heading: "6. Our Principles",
        points: [
          "Fairness: Complaints are handled impartially.",
          "Transparency: We communicate clearly throughout the process.",
          "Confidentiality: Customer information is handled responsibly.",
          "Accountability: We work towards timely and satisfactory resolutions.",
        ],
      },
      {
        heading: "7. Feedback and Suggestions",
        content:
          "We value your feedback. For suggestions or service-related comments, please email contact@bhavyta.com.",
      },
      {
        heading: "8. Contact Us",
        content:
          "Bhavyta Enterprises | Email: contact@bhavyta.com | Phone: +91 72020 10199 | Address: Sisilia Complex, Mota Varachha, Surat, Gujarat - 394101, India.",
      },
    ],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ policy: string }>;
}) {
  const { policy } = await params;
  if (!Object.hasOwn(policies, policy)) notFound();
  return pageMeta("/" + policy, policies[policy].title, policies[policy].intro);
}
export function generateStaticParams() {
  return Object.keys(policies).map((policy) => ({ policy }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ policy: string }>;
}) {
  const { policy } = await params;

  if (!Object.hasOwn(policies, policy)) notFound();

  const page = policies[policy];

  return (
    <article className="policyPage wrap max-w-3xl section space-y-8">
      <div className="space-y-3">
        <p className="eyebrow">Bhavyta Enterprises</p>
        <h1>{page.title}</h1>
        <p>{page.intro}</p>
        {policy === "privacy" && (
          <section className="space-y-2">
            <h2>Website analytics</h2>
            <p>
              We use random browser and session identifiers in local storage to
              count visitors. We record storefront pages, times, referring
              domains, device types and browser families. While a page is
              visible it sends an activity update every 30 seconds. These
              records exclude names, contact details, search terms and full
              referring URLs.
            </p>
            <p>
              We retain page activity for one year and keep the random visitor
              identifier and first visit date for lifetime counts. Turning
              analytics off clears the identifiers on this browser and stops
              future tracking here. We also respect Do Not Track and Global
              Privacy Control.
            </p>
            <AnalyticsPreference />
          </section>
        )}
      </div>

      <div className="space-y-8">
        <details className="policyIndex">
          <summary>On this page</summary>
          <ol>
            {page.sections.map((s, i) => (
              <li key={s.heading}>
                <a href={"#part-" + i}>{s.heading}</a>
              </li>
            ))}
          </ol>
        </details>
        {page.sections.map((section, i) => (
          <section id={"part-" + i} key={section.heading} className="space-y-3">
            <h2>{section.heading}</h2>

            {section.content && <p>{section.content}</p>}

            {section.points && (
              <ul className="list-disc pl-6 space-y-2">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <div className="flex flex-wrap gap-4">
        <Link href="/contact" className="btn">
          Contact Support
        </Link>
        <Link href="/" className="action">
          Back to Home
        </Link>
      </div>
    </article>
  );
}
