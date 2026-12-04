// Card fields without variants: the product page asks for variants(first: 100) itself, and Shopify
// refuses one query that asks for the same field twice with different arguments.
const CARD_BASE = `
  id handle title vendor productType tags availableForSale
  featuredImage { url altText width height }
  priceRange { minVariantPrice { amount currencyCode } }
  compareAtPriceRange { maxVariantPrice { amount currencyCode } }
`;
const CARD = `${CARD_BASE}
  variants(first: 1) { nodes { id availableForSale } }
`;

export const MENU = `
query Menu($handle: String!) {
  menu(handle: $handle) {
    items { id title url type
      items { id title url type
        items { id title url type }
      }
    }
  }
}`;

export const COLLECTION = `
query Collection($handle: String!, $first: Int!, $after: String, $sortKey: ProductCollectionSortKeys, $reverse: Boolean, $filters: [ProductFilter!]) {
  collection(handle: $handle) {
    id title description
    image { url altText }
    products(first: $first, after: $after, sortKey: $sortKey, reverse: $reverse, filters: $filters) {
      filters { id label type values { id label count input } }
      pageInfo { hasNextPage endCursor }
      nodes { ${CARD} }
    }
  }
}`;

/** Picture per collection, asked by handle (the collections "query" search has no handle filter,
 *  so the old search came back empty and Home showed blank tiles). Falls back to the first product's photo. */
export const collectionImages = (handles: string[]) => `
query CollectionImages {
${handles.map((h, i) => `  c${i}: collection(handle: ${JSON.stringify(h)}) { handle title image { url } products(first: 1) { nodes { featuredImage { url } } } }`).join('\n')}
}`;

export const PRODUCT = `
query Product($handle: String!) {
  product(handle: $handle) {
    ${CARD_BASE}
    description descriptionHtml
    options { name optionValues { name swatch { color } } }
    images(first: 20) { nodes { url altText width height } }
    variants(first: 100) { nodes {
      id title sku availableForSale
      price { amount currencyCode } compareAtPrice { amount currencyCode }
      image { url altText }
      selectedOptions { name value }
    } }
    swatchGroup: metafield(namespace: "hub", key: "swatch_group") {
      reference { ... on Metaobject { fields { key value } } }
    }
  }
}`;

/** Products of a colour group, 20 at a time: Shopify refuses one query that asks for
 *  250 products × their variants (query too costly), which broke every product page in build 104. */
export const SHADE_PRODUCTS = `
query ShadeProducts($ids: [ID!]!) {
  nodes(ids: $ids) { ... on Product {
    handle title availableForSale featuredImage { url }
    variants(first: 10) { nodes { id sku title availableForSale price { amount } image { url } } }
  } }
}`;

export const RECOMMEND = `
query Recommend($id: ID!) {
  productRecommendations(productId: $id) { ${CARD} }
}`;

export const SEARCH = `
query Search($q: String!, $first: Int!, $after: String) {
  search(query: $q, first: $first, after: $after, types: PRODUCT) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes { ... on Product { ${CARD} } }
  }
}`;

export const PRODUCTS_QUERY = `
query Products($q: String!, $first: Int!, $after: String) {
  products(query: $q, first: $first, after: $after, sortKey: BEST_SELLING) {
    pageInfo { hasNextPage endCursor }
    nodes { ${CARD} }
  }
}`;

const CART = `
  id checkoutUrl totalQuantity
  cost { subtotalAmount { amount currencyCode } }
  lines(first: 250) { nodes {
    id quantity
    cost { totalAmount { amount currencyCode } }
    merchandise { ... on ProductVariant {
      id title image { url altText } price { amount currencyCode }
      product { title handle vendor }
    } }
  } }
`;

export const CART_GET = `query Cart($id: ID!) { cart(id: $id) { ${CART} } }`;
export const CART_CREATE = `mutation CartCreate($lines: [CartLineInput!]) {
  cartCreate(input: { lines: $lines }) { cart { ${CART} } userErrors { message } } }`;
export const CART_ADD = `mutation CartAdd($id: ID!, $lines: [CartLineInput!]!) {
  cartLinesAdd(cartId: $id, lines: $lines) { cart { ${CART} } userErrors { message } } }`;
export const CART_UPDATE = `mutation CartUpdate($id: ID!, $lines: [CartLineUpdateInput!]!) {
  cartLinesUpdate(cartId: $id, lines: $lines) { cart { ${CART} } userErrors { message } } }`;

/** Ties the basket to the signed-in customer, so checkout opens with their details. Returns only what we check. */
export const CART_IDENTIFY = `mutation CartIdentify($id: ID!, $token: String!) {
  cartBuyerIdentityUpdate(cartId: $id, buyerIdentity: { customerAccessToken: $token }) { cart { id checkoutUrl } userErrors { message } } }`;
