export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { targetRow, webAppUrl } = req.body;
  if (!webAppUrl) {
    return res.status(400).json({ error: 'Thiếu webAppUrl' });
  }

  try {
    // 1. Lấy danh sách đơn + cookie từ Google Apps Script
    const listRes = await fetch(`${webAppUrl}?action=getOrdersForCheck&row=${targetRow || 'ALL'}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const listData = await listRes.json();
    const ordersToCheck = Array.isArray(listData?.orders) ? listData.orders : [];

    if (ordersToCheck.length === 0) {
      return res.status(200).json({
        success: true,
        checked: 0,
        updated: 0,
        message: 'Không có đơn nào có cookie hợp lệ cần kiểm tra.',
      });
    }

    const updatedResults = [];
    const errors = [];

    // 2. Lặp qua từng đơn và gọi thẳng API Shopee
    for (const item of ordersToCheck) {
      const { row, orderId, cookie } = item;
      if (!orderId || !cookie || orderId === 'ID Đơn') continue;

      // Parse mọi định dạng cookie (chuỗi thô, mảng JSON [...], hoặc object J2TEAM {"cookies":[...]})
      let cookieHeader = String(cookie).trim();
      if (cookieHeader.startsWith('{') || cookieHeader.startsWith('[')) {
        try {
          const parsed = JSON.parse(cookieHeader);
          const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.cookies) ? parsed.cookies : null;
          if (arr) {
            cookieHeader = arr
              .filter((c) => c && c.name && c.value !== undefined)
              .map((c) => `${c.name}=${c.value}`)
              .join('; ');
          }
        } catch (e) {}
      }

      const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Referer': 'https://shopee.vn/user/purchase/',
        'Cookie': cookieHeader,
        'X-Shopee-Language': 'vi',
        'X-Requested-With': 'XMLHttpRequest',
      };

      try {
        const searchUrl = `https://shopee.vn/api/v4/order/search_order_list?keyword=${encodeURIComponent(orderId)}&limit=5&offset=0`;
        const searchRes = await fetch(searchUrl, { headers });
        const searchData = await searchRes.json();

        if (searchData.error && searchData.error !== 0) {
          errors.push(`Dòng #${row} (${orderId}): Cookie die hoặc bị Shopee chặn (mã lỗi ${searchData.error})`);
          continue;
        }

        const orderList = searchData?.data?.details_list || [];
        const matchedOrder = orderList.find(
          (o) => o?.info_card?.order_list_cards?.[0]?.order_sn === orderId
        );

        if (!matchedOrder) {
          errors.push(`Dòng #${row}: Không tìm thấy đơn ${orderId} trong acc`);
          continue;
        }

        const internalOrderId = matchedOrder.info_card.order_id;
        const detailUrl = `https://shopee.vn/api/v4/order/get_order_detail?order_id=${internalOrderId}`;
        const detailRes = await fetch(detailUrl, { headers });
        const detailData = await detailRes.json();

        const infoCard = detailData?.data?.info_card || {};
        const parcelCard = infoCard?.parcel_cards?.[0] || {};
        const trackingNo = parcelCard?.tracking_info?.tracking_number || '';
        const statusLabel = infoCard?.order_status_label || matchedOrder?.info_card?.status_label?.text || '';

        updatedResults.push({
          row,
          orderId,
          trackingNo,
          status: statusLabel,
        });
      } catch (err) {
        errors.push(`Dòng #${row}: Lỗi kết nối Shopee (${err.message})`);
      }

      if (ordersToCheck.length > 1) {
        await new Promise((r) => setTimeout(r, 800));
      }
    }

    // 3. Đẩy kết quả cập nhật ngược lại Google Sheet qua Apps Script
    if (updatedResults.length > 0) {
      await fetch(webAppUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'updateOrdersFromWeb',
          orders: updatedResults,
        }),
      });
    }

    return res.status(200).json({
      success: true,
      checked: ordersToCheck.length,
      updated: updatedResults.length,
      results: updatedResults,
      errors,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
}
