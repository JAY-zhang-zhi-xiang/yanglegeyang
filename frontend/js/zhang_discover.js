/* 张志翔 | 24002060419 | 2026-12-10 | GPT-6 */
(function () {
  'use strict';
  const zhang_page_kind = document.body.dataset.zhangPage;
  const zhang_escape = window.zhang_app.escapeHtml;
  const zhang_retry = document.getElementById('zhang_retry');
  const zhang_date = function (zhang_value) { return new Date(zhang_value).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }); };
  const zhang_local_image = function (zhang_path) { return /^images\/[a-zA-Z0-9_./-]+\.(png|jpe?g|webp)$/i.test(zhang_path) ? zhang_path : 'images/ui/logo.png'; };

  if (zhang_page_kind === 'announcement') {
    const zhang_params = new URLSearchParams(location.search);
    const zhang_id = Number(zhang_params.get('id'));
    const zhang_return = new URLSearchParams();
    if (zhang_params.get('q')) zhang_return.set('q', zhang_params.get('q').slice(0, 80));
    if (/^[1-9]\d{0,5}$/.test(zhang_params.get('page') || '')) zhang_return.set('page', zhang_params.get('page'));
    for (const zhang_element of [document.getElementById('zhang_back_list'), document.getElementById('zhang_return_list')]) zhang_element.href = 'announcements.html' + (zhang_return.size ? '?' + zhang_return : '');
    async function zhang_load_article() {
      const zhang_title = document.getElementById('zhang_notice_title');
      const zhang_body = document.getElementById('zhang_notice_body');
      const zhang_meta = document.getElementById('zhang_notice_meta');
      zhang_retry.hidden = true;
      document.getElementById('zhang_article').setAttribute('aria-busy', 'true');
      try {
        if (!Number.isSafeInteger(zhang_id) || zhang_id < 1) throw Object.assign(new Error('请从公告列表选择一条消息。'), { zhang_status: 400 });
        const { zhang_item } = await window.zhang_api.request('/announcements/' + zhang_id);
        document.title = zhang_item.zhang_title + ' - 东小龙消消乐';
        zhang_title.textContent = zhang_item.zhang_title;
        zhang_meta.textContent = '东小龙官方 · ' + zhang_date(zhang_item.zhang_date);
        zhang_meta.hidden = false;
        zhang_body.textContent = zhang_item.zhang_content;
        window.zhang_api.request('/announcements?zhang_size=4').then(function (zhang_data) {
          document.getElementById('zhang_related').innerHTML = zhang_data.zhang_list.filter(zhang_item => zhang_item.zhang_id !== zhang_id).slice(0, 3).map(zhang_item => '<a href="announcement.html?id=' + zhang_item.zhang_id + '">' + zhang_escape(zhang_item.zhang_title) + ' →</a>').join('');
          document.getElementById('zhang_more_notices').hidden = !document.getElementById('zhang_related').children.length;
        }).catch(function (zhang_error) { console.error('近期公告读取失败', zhang_error); });
      } catch (zhang_error) {
        zhang_title.textContent = [400, 404].includes(zhang_error.zhang_status) ? '这条公告暂时找不到' : '公告加载失败';
        zhang_body.textContent = zhang_error.message;
        zhang_meta.hidden = true;
        zhang_retry.hidden = [400, 404].includes(zhang_error.zhang_status);
      } finally { document.getElementById('zhang_article').setAttribute('aria-busy', 'false'); }
    }
    zhang_retry.addEventListener('click', zhang_load_article);
    zhang_load_article();
    return;
  }

  const zhang_is_album = zhang_page_kind === 'album';
  const zhang_form = document.getElementById('zhang_search_form');
  const zhang_keyword = document.getElementById('zhang_keyword');
  const zhang_category = document.getElementById('zhang_category');
  const zhang_results = document.getElementById('zhang_content_results');
  const zhang_status = document.getElementById('zhang_content_status');
  const zhang_pager = document.getElementById('zhang_content_pager');
  const zhang_previous = document.getElementById('zhang_previous');
  const zhang_next = document.getElementById('zhang_next');
  let zhang_current_page = 1;
  let zhang_request_id = 0;
  let zhang_items = [];

  function zhang_read_url() {
    const zhang_params = new URLSearchParams(location.search);
    const zhang_number = Number(zhang_params.get('page') || 1);
    zhang_current_page = Number.isInteger(zhang_number) && zhang_number > 0 && zhang_number <= 100000 ? zhang_number : 1;
    zhang_keyword.value = (zhang_params.get('q') || '').slice(0, 80);
    return (zhang_params.get('category') || '').slice(0, 40);
  }

  function zhang_navigate(zhang_page_number, zhang_clear) {
    const zhang_params = new URLSearchParams();
    const zhang_text = zhang_clear ? '' : zhang_keyword.value.trim();
    if (zhang_text) zhang_params.set('q', zhang_text);
    if (!zhang_clear && zhang_category && zhang_category.value) zhang_params.set('category', zhang_category.value);
    if (zhang_page_number > 1) zhang_params.set('page', zhang_page_number);
    history.pushState(null, '', location.pathname + (zhang_params.size ? '?' + zhang_params : ''));
    zhang_load();
  }

  async function zhang_load() {
    const zhang_requested_category = zhang_read_url();
    const zhang_ticket = ++zhang_request_id;
    const zhang_query = new URLSearchParams({ zhang_page: zhang_current_page, zhang_size: zhang_is_album ? 8 : 5, zhang_keyword: zhang_keyword.value.trim() });
    if (zhang_is_album && zhang_requested_category) zhang_query.set('zhang_category', zhang_requested_category);
    zhang_status.textContent = '正在读取' + (zhang_is_album ? '职业图鉴' : '公告') + '…';
    zhang_retry.hidden = true;zhang_pager.hidden = true;zhang_results.replaceChildren();zhang_results.setAttribute('aria-busy', 'true');
    try {
      const zhang_data = await window.zhang_api.request((zhang_is_album ? '/cards?' : '/announcements?') + zhang_query);
      if (zhang_ticket !== zhang_request_id) return;
      zhang_items = zhang_data.zhang_list;
      if (zhang_category) {
        zhang_category.replaceChildren(new Option('全部职业', ''));
        for (const zhang_value of zhang_data.zhang_categories) zhang_category.add(new Option(zhang_value, zhang_value));
        if (zhang_requested_category && !zhang_data.zhang_categories.includes(zhang_requested_category)) zhang_category.add(new Option(zhang_requested_category, zhang_requested_category));
        zhang_category.value = zhang_requested_category;
      }
      zhang_status.textContent = '共找到 ' + zhang_data.zhang_total + (zhang_is_album ? ' 位职业东小龙' : ' 条公告');
      zhang_results.innerHTML = zhang_items.map(function (zhang_item) {
        if (zhang_is_album) return '<article class="zhang_album_card"><button class="zhang_album_image" type="button" data-zhang-card="' + zhang_item.zhang_id + '" aria-label="查看' + zhang_escape(zhang_item.zhang_name) + '"><img loading="lazy" src="' + zhang_escape(zhang_local_image(zhang_item.zhang_image)) + '" alt="' + zhang_escape(zhang_item.zhang_name) + '"></button><div class="zhang_album_copy"><span class="zhang_album_category">' + zhang_escape(zhang_item.zhang_category) + '</span><h2>' + zhang_escape(zhang_item.zhang_name) + '</h2><p>' + zhang_escape(zhang_item.zhang_description) + '</p></div></article>';
        const zhang_day = new Date(zhang_item.zhang_date);
        const zhang_link = new URLSearchParams(location.search);zhang_link.set('id', zhang_item.zhang_id);
        return '<a class="zhang_notice_row" href="announcement.html?' + zhang_escape(zhang_link.toString()) + '"><time class="zhang_notice_date" datetime="' + zhang_escape(zhang_item.zhang_date) + '"><strong>' + String(zhang_day.getMonth() + 1).padStart(2, '0') + '/' + String(zhang_day.getDate()).padStart(2, '0') + '</strong><span>' + zhang_day.getFullYear() + '</span></time><div><h2>' + zhang_escape(zhang_item.zhang_title) + '</h2><p>' + zhang_escape(zhang_item.zhang_content) + '</p></div><span class="zhang_notice_arrow" aria-hidden="true">→</span></a>';
      }).join('');
      if (!zhang_items.length) zhang_results.innerHTML = '<div class="zhang_discover_empty"><h2>这里暂时没有内容</h2><p>试试其他关键词，或清除筛选重新浏览。</p></div>';
      const zhang_pages = Math.max(1, Math.ceil(zhang_data.zhang_total / zhang_data.zhang_size));
      zhang_pager.hidden = zhang_pages <= 1 && zhang_current_page === 1;
      zhang_previous.disabled = zhang_current_page <= 1;zhang_next.disabled = zhang_current_page >= zhang_pages;
      document.getElementById('zhang_page_label').textContent = '第 ' + zhang_current_page + ' 页 / 共 ' + zhang_pages + ' 页';
    } catch (zhang_error) {
      if (zhang_ticket !== zhang_request_id) return;
      zhang_status.textContent = '读取失败：' + zhang_error.message;zhang_retry.hidden = false;
    } finally { if (zhang_ticket === zhang_request_id) zhang_results.setAttribute('aria-busy', 'false'); }
  }
  zhang_form.addEventListener('submit', function (zhang_event) { zhang_event.preventDefault();zhang_navigate(1, false); });
  zhang_form.addEventListener('reset', function (zhang_event) { zhang_event.preventDefault();zhang_navigate(1, true); });
  zhang_previous.addEventListener('click', function () { zhang_navigate(Math.max(1, zhang_current_page - 1), false); });
  zhang_next.addEventListener('click', function () { zhang_navigate(zhang_current_page + 1, false); });
  zhang_retry.addEventListener('click', zhang_load);
  window.addEventListener('popstate', zhang_load);
  if (zhang_category) zhang_category.addEventListener('change', function () { zhang_navigate(1, false); });
  if (zhang_is_album) zhang_results.addEventListener('click', function (zhang_event) {
    const zhang_button = zhang_event.target.closest('[data-zhang-card]');if (!zhang_button) return;
    const zhang_item = zhang_items.find(zhang_item => zhang_item.zhang_id === Number(zhang_button.dataset.zhangCard));if (!zhang_item) return;
    document.getElementById('zhang_card_title').textContent = zhang_item.zhang_name;
    document.getElementById('zhang_card_description').textContent = zhang_item.zhang_category + ' · ' + zhang_item.zhang_description;
    document.getElementById('zhang_card_image').src = zhang_local_image(zhang_item.zhang_image);
    document.getElementById('zhang_card_image').alt = zhang_item.zhang_name;
    document.getElementById('zhang_card_dialog').showModal();
  });
  zhang_load();
}());
