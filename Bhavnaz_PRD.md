# Bhavna'z --- Product Requirements Document (PRD)

**Project:** Bhavna'z\
**Product:** E-commerce website for handmade women's clothing\
**Document version:** 1.0\
**Status:** Requirements draft

------------------------------------------------------------------------

## 1. Product Overview

Bhavna'z is an e-commerce website where customers can discover and
purchase handmade clothing for women. Customers can shop ready-made
designs or submit their own ideas, reference images and body
measurements to request personalized outfits.

The website should provide a premium boutique shopping experience while
giving the owner control over products, orders, inventory, promotions
and website content.

## 2. Product Goals

-   Sell unique handmade women's clothing online.
-   Showcase handcrafted designs through high-quality product imagery
    and clear product information.
-   Make it easy for customers to discover products and complete
    purchases.
-   Allow customers to request personalized outfits.
-   Provide a straightforward way for customers to track orders.
-   Allow the owner to manage the website without changing code.

## 3. Target Audience

Women who appreciate custom-designed and handcrafted fashion, as well as
customers interested in handmade women's clothing.

## 4. Brand and Visual Direction

-   **Brand name:** Bhavna'z
-   **Visual direction:** Luxury boutique with traditional Indian
    aesthetics.
-   **Colour palette:** Ivory, Champagne Gold and Deep Maroon.
-   **Typography:** Modern sans-serif.
-   **Overall feel:** Premium, elegant, minimal and fashion-oriented.

The website should not look like a generic Amazon- or Flipkart-style
storefront. Those platforms are references for expected shopping
functionality, not visual design.

Avoid: - A cluttered homepage. - Too many colours or flashy
animations. - Cheap-looking product cards. - Excessive popups. - An
overly complicated checkout.

## 5. Website Pages

### Customer-facing pages

1.  Home
2.  Shop All
3.  Categories
4.  Collections
5.  Product Details
6.  Custom Outfit Request
7.  Shopping Cart
8.  Checkout
9.  Login / Signup
10. My Account
11. My Orders / Order Details
12. My Customization Requests
13. About Us
14. Contact Us
15. FAQs
16. Shipping, Cancellation and Return Policy

### Admin pages

1.  Admin Login
2.  Admin Dashboard
3.  Product Management
4.  Order Management
5.  Customization Request Management
6.  Customer Management
7.  Inventory Management

A wishlist is not required for the initial launch.

## 6. Homepage Requirements

The homepage should feel like a premium fashion boutique, with clear
visual hierarchy and attractive product photography.

### 6.1 Homepage sections

Initial sections: - New Arrivals - Trending - Bestsellers - Festive
Wear - Custom Outfit section

The Custom Outfit section should be moderate in size, with an image,
heading, short description and a **Create Your Custom Outfit** call to
action.

The admin can: - Add or remove products from homepage sections. - Change
section order. - Enable or disable sections. - Update section content.

### 6.2 Promotional banner

Only one promotional banner should be displayed at a time.

The banner should have an elegant ivory-oriented design and may
contain: - Promotional heading. - Highlighted offer. - Supporting
description. - Call-to-action button.

The admin can change the image, heading, description, button text and
destination; enable, disable or remove the banner; and replace it
without code changes.

### 6.3 Homepage exclusions

The initial homepage will not include: - An Instagram photo gallery. - A
newsletter signup section. - Customer testimonials. - Recently viewed
products. - Customer reviews.

Product reviews appear on individual product pages only.

The official Instagram profile link/icon should appear on the About Us
page. The profile URL can be added later.

## 7. Product Catalogue and Browsing

### 7.1 Product categories

The catalogue may include: - Ethnic wear. - Western wear. - Kurtis. -
Sarees. - Blouses. - Dresses and gowns. - Custom-designed outfits. -
Other handmade women's clothing.

The admin should be able to create, edit and remove categories.

### 7.2 Collections

Customers can browse curated collections, initially: - New Arrivals. -
Trending. - Bestsellers. - Festive Wear.

The admin controls collection membership and product display order.

### 7.3 Search, filters and sorting

-   Provide a search bar for product-name searches, such as "Red Kurti",
    "Designer Blouse" or "Saree".
-   No filters are required initially.
-   No sorting controls are required initially.
-   Product display order is controlled by the admin.

## 8. Product Details

Each product page should support: - Product name. - Regular price. -
Applicable first-order offer information. - Stock availability. -
Available sizes and colours. - Product description. - Fabric/material
details. - Care instructions. - Product images with zoom. - Optional
additional images. - Optional product video. - Product-specific size
chart, if provided. - Reviews and ratings. - Quantity selector. - Add to
Cart. - Buy Now. - Delivery information. - Return and cancellation
policy. - Related products.

At least one primary product image is required. Additional images and
video are optional.

### 8.1 Sizes and variants

Initial standard sizes: - XS - S - M - L - XL - XXL

Products may have multiple colours. Every size-colour combination has
independently managed stock.

Customers select a size and colour before purchasing. Out-of-stock
combinations cannot be purchased.

Logged-in customers can see the exact stock quantity for a selected
variant. Guests can see available size and colour options but not exact
stock quantities.

Custom body measurements are collected only through the Custom Outfit
Request form, not on ordinary product pages.

### 8.2 Product status

The admin can manage product statuses: - Active. - Out of Stock. -
Draft.

Only eligible active products and available variants can be purchased.

## 9. Guest and Registered Customer Experience

### 9.1 Guests

Guests can: - Browse the homepage, categories and collections. - Search
and view products. - View product images, optional videos, descriptions
and prices. - View available sizes and colours. - View size charts,
discounts and product reviews. - Use WhatsApp enquiry links without
logging in.

Guests cannot: - Add products to cart. - Buy or place orders. - Submit
customization requests. - Access My Account or My Orders. - See exact
variant stock quantities.

There is no guest cart.

### 9.2 Registered customers

Login is required to: - Add products to cart. - Place orders. - Submit
customization requests. - Access My Account, My Orders and My
Customization Requests. - View exact stock quantities.

## 10. Authentication and Account

Support: 1. Email and password. 2. Phone number and OTP. 3. Continue
with Google.

Provide Forgot Password functionality. A separate Change Password option
in My Account is not required.

Customers can edit: - Name. - Phone number. - Email address. - Saved
delivery address.

Each customer has one saved delivery address, which can be edited or
replaced.

The address must be updated in My Account before placing an order.
Checkout uses the saved address; customers do not enter a different
address during checkout.

## 11. Shopping Cart

The cart supports multiple different products in one order.

Customers can: - Add products with selected size and colour. - Add
multiple quantities of the same variant, subject to stock. - Change
quantity. - Change size or colour directly in the cart, subject to
availability. - Remove items. - View item prices and the cart total. -
Proceed to checkout for all eligible items.

A successful Add to Cart action should show a notification with a View
Cart option.

The cart should persist across visits and logins.

If a product becomes unavailable while in the cart: - Keep it in the
cart. - Show an Out of Stock label. - Prevent checkout for that item. -
Do not send an additional notification.

Removing a product should trigger a confirmation popup.

## 12. Checkout and Orders

Checkout should show: - Products and selected variants. - Quantities. -
Subtotal. - Applicable discount. - Delivery charges. - Final payable
amount. - Saved delivery address. - Payment options.

After successful order placement, redirect the customer to My Orders. Do
not create a separate order-confirmation page.

Each order receives a unique ID, for example `BHZ-2026-00125`.

### 12.1 Order details

Clicking an order in My Orders opens its Order Details page. It should
show: - Purchased products and product information. - Size, colour and
quantity. - Order ID. - Amount and applicable discount. - Delivery
address. - Payment method and status. - Transaction/reference ID, where
available. - Current order status.

There is no downloadable PDF invoice and no separate payment-history
page. Payment information is shown inside the relevant order details.

There is no Buy Again button. Clicking a purchased product opens its
normal Product Details page, where the customer can shop for it through
the usual process.

### 12.2 Order status

Customers see only the current status, not a detailed progress timeline.

Statuses may include: - Order Placed. - Order Confirmed. - Processing /
Being Handcrafted. - Shipped. - Out for Delivery. - Delivered.

No estimated delivery date is shown.

Customers cannot cancel orders directly on the website. They must
contact Bhavna'z through WhatsApp, subject to the cancellation policy.

## 13. Payments

### 13.1 Online prepaid payments

Accepted methods: - UPI, including Google Pay, PhonePe and Paytm. -
Debit cards. - Credit cards. - Net banking.

Customers can complete prepaid payment directly on the website without
WhatsApp discussion.

### 13.2 Cash on Delivery

COD is an option for any items, but customers who choose it must talk to
Bhavna'z on WhatsApp.

Workflow: 1. Customer selects COD. 2. Website instructs the customer to
contact Bhavna'z on WhatsApp. 3. Customer discusses and confirms the
order. 4. Admin confirms the order. 5. The order moves to Processing and
stock is reduced.

For customized products, advance payment is mandatory. COD cannot
replace the required advance; the remaining payment follows the terms
agreed with the customer.

### 13.3 Payment status and failures

Payment statuses: - Paid. - Pending. - Failed.

Show the payment method and transaction/reference ID where available.

-   Do not mark an order as Paid until payment is verified.
-   Provide a retry option for eligible failed transactions.
-   If the customer closes the website or payment gateway during
    payment, keep the order Payment Pending.
-   Verify the previous transaction before another attempt to avoid
    double payment.
-   Failed or abandoned payments must not reduce stock.

## 14. Custom Outfit Requests

Customers can request personalized clothing by submitting: 1. Reference
images. 2. Body measurements. 3. Design description. 4. Fabric
preferences. 5. Colour preferences. 6. Other relevant preferences.

Login is required.

### 14.1 Review and quotation process

-   The owner manually reviews each request.
-   The owner decides feasibility.
-   The owner communicates with the customer through WhatsApp.
-   The price is finalized with the customer.
-   Quotation acceptance happens through WhatsApp, not on the website.
-   The admin can convert an accepted request into an order.

A customization request is not automatically a confirmed order.

Customized outfits require advance payment. The advance amount is
decided by the owner; the remaining payment follows the agreed terms.

### 14.2 Request history and updates

My Customization Requests should show: - Design description. - Uploaded
images. - Measurements. - Preferences. - Quotation. - Current status.

Customers can upload additional reference images to an existing request
until the design is finalized.

Customers cannot cancel customization requests themselves; they must
contact Bhavna'z through WhatsApp.

All customization communication and clarification happens through
WhatsApp. No website messaging or live chat is required.

## 15. WhatsApp Communication and Order Notifications

WhatsApp is the primary communication channel for: - Product
enquiries. - Customization discussions. - COD confirmation. - Order
queries. - Cancellation and return requests.

A floating WhatsApp button appears only on: - Home. - Product Details. -
Custom Outfit Request.

Guests can use it.

### 15.1 Order notifications

Order updates are provided through both WhatsApp and the website.

WhatsApp messages are sent for important updates only: - Order
confirmation. - Order shipped. - Order delivered.

The website displays the current status under My Orders.

### 15.2 WhatsApp consent

-   Customers using email/password or Google login see a WhatsApp
    consent checkbox at checkout.
-   Customers using phone-number-and-OTP login have WhatsApp updates
    enabled automatically using their verified phone number.

Handling customers who do not have WhatsApp is outside the initial
scope.

## 16. Promotional Offers and Discounts

The initial offer is: - 10% off the first order. - No coupon code. -
Automatically applied at checkout. - Usable only once per eligible
customer. - Applies to regular and customized outfits. - Applies
regardless of payment method, including COD.

The offer is not permanent or hardcoded.

### 16.1 Admin control

The admin can: - Change the discount percentage. - Enable or disable the
offer. - Remove the offer. - Change heading, description and banner
image. - Configure eligibility, including first-order-only behaviour. -
Choose whether it applies to regular products, customized outfits or
both. - Set start and end dates.

Only one promotional offer can be active at a time. The admin can
replace it with another offer, such as a festive promotion.

The system must prevent repeated use when an offer is configured as a
one-time first-order offer.

No coupon-code system or individual product markdown/sale-price system
is required initially. The admin sets regular product prices; the
promotional offer is managed separately.

## 17. Delivery

-   Free delivery applies above an order-value threshold set by the
    admin.
-   Delivery charges apply below that threshold.
-   The threshold must be editable.
-   No express delivery is required initially.
-   No weight-based or location-based delivery pricing is required
    initially.
-   Do not show estimated delivery dates.

The exact free-delivery threshold is still to be decided.

## 18. Returns and Cancellations

### 18.1 Regular products

Returns or cancellations are considered only for genuine issues, such
as: - Fitting problems. - Torn or damaged items. - Other genuine product
issues.

Change-of-mind returns are not accepted because handmade products cannot
simply be taken back and resold.

### 18.2 Customized products

Once production has started, cancellation or returns are not permitted
except for genuine issues, such as: - Incorrect measurements caused by
Bhavna'z. - Defective stitching. - Damaged products.

### 18.3 Reporting and refunds

-   Damaged, defective or incorrect products must be reported within 3
    days of delivery.
-   Customers report issues through WhatsApp.
-   Photo or video upload is not mandatory.
-   Refund handling happens through WhatsApp.
-   No refund-status or refund-tracking feature is required on the
    website.

## 19. Admin Dashboard

The admin should have comprehensive control over the website, comparable
to the management capabilities expected from a major e-commerce
platform.

Admin capabilities include:

### Products and catalogue

-   Add, edit and delete products.
-   Manage descriptions, prices, categories, images, videos and size
    charts.
-   Manage sizes, colours and variants.
-   Manage product statuses.
-   Manage categories and collections.

### Inventory

-   Manage stock independently for each size-colour combination.
-   View and update stock quantities.

### Homepage and content

-   Manage the single active homepage banner.
-   Manage homepage sections, their order and product assignments.
-   Enable or disable sections.
-   Manage About Us, Contact Us, FAQs and policies.
-   Manage other applicable website content without code changes.

### Orders and customers

-   View and manage orders.
-   Update order statuses.
-   Confirm COD orders after WhatsApp discussion.
-   View customer details and order records.
-   Manage customer records.

### Customization requests

-   Review requests, images, measurements and preferences.
-   Manage quotations and request statuses.
-   Convert accepted requests into orders.
-   Coordinate with customers through WhatsApp.

### Promotions and delivery

-   Manage the active promotional offer.
-   Set discount, eligibility and validity dates.
-   Configure the free-delivery threshold.

### Analytics

Admin-only analytics should include: - Revenue. - Total orders. - Total
customers. - Bestselling products. - Monthly sales graph. - Pending
orders. - Pending customization requests. - Performance over time.

Analytics must never be visible to customers.

## 20. Out of Scope for Initial Launch

The following are not required initially: - Wishlist. - Guest cart or
guest checkout. - Product filters and sorting. - Homepage Instagram
gallery. - Homepage newsletter. - Homepage testimonials. - Recently
viewed products. - Separate size-guide page. - Multiple rotating
homepage banners. - Buy Again button. - Downloadable PDF invoices. -
Separate payment-history page. - Website live chat or custom-request
messaging. - Customer-initiated order cancellation. - Customer-initiated
customization-request cancellation. - Refund tracking. - Estimated
delivery dates. - Express delivery. - Weight-based or location-based
delivery pricing. - Coupon codes. - Individual product
sale-price/markdown campaigns. - Multiple simultaneous promotional
offers.

## 21. Open Decisions

-   Exact order value above which delivery becomes free.
-   Official Instagram profile URL/handle.
-   Final policy wording and any operational details the owner wants to
    publish.
-   Order-notification implementation details and provider selection.

------------------------------------------------------------------------

**End of PRD --- Version 1.0**
