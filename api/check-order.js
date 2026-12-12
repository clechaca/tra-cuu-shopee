export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { order_sn, cookie } = req.body;
  if (!order_sn || !cookie) {
    return res.status(400).json({ error: 'Thiếu mã đơn hoặc cookie' });
  }

  let cookieHeader = cookie.trim();
  if (cookieHeader.startsWith('[')) {
    try {
      const parsed = JSON.parse(cookieHeader);
      cookieHeader = parsed.map(c => `${c.name}=${c.value}`).join('; ');
    } catch (e) {}
  }

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept': 'application/json',
    'Referer': 'https://shopee.vn/user/purchase/',
    'Cookie': cookieHeader,
    'X-Shopee-Language': 'vi',
    'X-Requested-With': 'XMLHttpRequest'
  };

  try {
    const searchUrl = `https://shopee.vn/api/v4/order/search_order_list?keyword=${encodeURIComponent(order_sn)}&limit=5&offset=0`;
    const searchRes = await fetch(searchUrl, { headers });
    const searchData = await searchRes.json();

    if (searchData.error && searchData.error !== 0) {
      return res.status(200).json({
        success: false,
        status: 'COOKIE_DIE',
        message: 'Cookie hết hạn hoặc bị Shopee chặn (mã lỗi: ' + searchData.error + ')'
      });
    }

    const orderList = searchData?.data?.details_list || [];
    const matchedOrder = orderList.find(
      item => item?.info_card?.order_list_cards?.[0]?.order_sn === order_sn
    );

    if (!matchedOrder) {
      return res.status(200).json({
        success: false,
        status: 'NOT_FOUND',
        message: 'Không tìm thấy đơn trong tài khoản này'
      });
    }

    const orderId = matchedOrder.info_card.order_id;

    const detailUrl = `https://shopee.vn/api/v4/order/get_order_detail?order_id=${orderId}`;
    const detailRes = await fetch(detailUrl, { headers });
    const detailData = await detailRes.json();

    const infoCard = detailData?.data?.info_card || {};
    const parcelCard = infoCard?.parcel_cards?.[0] || {};
    const trackingNumber = parcelCard?.tracking_info?.tracking_number || '';
    const statusLabel = infoCard?.order_status_label || matchedOrder?.info_card?.status_label?.text || '';
    const cancelReason = infoCard?.cancel_reason || '';

    return res.status(200).json({
      success: true,
      order_sn,
      order_id: orderId,
      tracking_number: trackingNumber,
      status: statusLabel,
      cancel_reason: cancelReason
    });

  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
}
