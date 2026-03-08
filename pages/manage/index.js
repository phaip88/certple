import { useEffect } from 'react';
import Head from 'next/head';
import { dTitle, tc } from '@components/main';
import { getStoredValue, setStoredValue } from '@components/storage';

export default () => {

    useEffect(() => {
        let expiryTimer = null;

        const escapeHTML = (value) => String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\"/g, "&quot;")
            .replace(/'/g, "&#39;");

        const init = async () => {
            const dataDiv = document.getElementById('dataDiv');
            const tableWrap = document.querySelector('.q-table');

            if (!dataDiv || !tableWrap) {
                return;
            }

            const rawData = await getStoredValue('q-manageDataPairs');
            const notFound = '未知';
            let data = [];

            try {
                data = rawData ? JSON.parse(rawData) : [];
            } catch {
                tc('证书数据已损坏，请前往设置页重新导入或清理。', 3000);
                return;
            }

            if (data.length != 0) {
                const rows = [];
                data.forEach((d, i) => {
                const pem = d.cert || notFound;
                const key = d.key || notFound;
                const domain = Array.isArray(d.domains) ? d.domains.join(', ') : (d.domains || notFound);
                const time = d.time || '';
                const index = i + 1;
                const safePem = escapeHTML(pem);
                const safeKey = escapeHTML(key);
                const safeDomain = escapeHTML(domain);
                const safeTime = escapeHTML(time);

                rows.push(`
                    <tr>
                        <td># ${index}</td>
                        <td>${safeDomain}</td>
                        <td class="guoqi-time" data-time="${safeTime}"></td>
                        <td>
                            <a href="#!" class="downPem" data-id="${index}">下载 .pem</a>
                            <span> | </span>
                            <a href="#!" class="downKey" data-id="${index}">下载 .key</a>
                            <span> | </span>
                            <a href="#!" class="delete" data-id="${i}">删除</a>
                            <span> | </span>
                            <a href="#!" class="update" data-id="${index}">续期</a>
                            <span> | </span>
                            <a href="#!" data-id="${index}" data-bs-toggle="collapse" data-bs-target="#td-collapse-${index}" aria-expanded="false" aria-controls="td-collapse-${index}">显示源字符串</a>
                            <div class="collapse" id="td-collapse-${index}">
                                <div class="pt-4">
                                    <div class="mb-3">
                                        <label>证书内容 (PEM)</label>
                                        <textarea class="form-control" rows="4">${safePem}</textarea>
                                    </div>
                                    <label>私钥内容 (KEY)</label>
                                    <textarea class="form-control" rows="4">${safeKey}</textarea>
                                </div>
                            </div>
                        </td>
                    </tr>
                    <pre id="td-pem-${index}" class="d-none">${safePem}</pre>
                    <pre id="td-key-${index}" class="d-none">${safeKey}</pre>
                    <pre id="td-domain-${index}" class="d-none">${safeDomain}</pre>
                `);
                });
                dataDiv.innerHTML = rows.join('');
            } else {
                tableWrap.innerHTML = "<p>您还没有申请任何一个证书，请前往 <a href='/'>申请证书</a> 页面开始 ~</p>";
            };



            const guoqiTimes = document.querySelectorAll('.guoqi-time');
            function updateGuoqiTimes() {
                guoqiTimes.forEach(i => {
                const now = new Date();
                let time = (new Date((new Date(i.getAttribute('data-time'))).getTime() + 90 * 24 * 60 * 60 * 1000)) - now;
                if (time < 0 || time === 0) {
                    i.textContent = '已过期';
                } else {
                    const days = Math.floor(time / (1000 * 60 * 60 * 24));
                    const hours = Math.floor((time % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                    const minutes = Math.floor((time % (1000 * 60 * 60)) / (1000 * 60));
                    const timeOut = `${days} 天 ${hours} 小时 ${minutes} 分`;
                    i.textContent = timeOut;
                };
                });
            }
            expiryTimer = window.setInterval(updateGuoqiTimes, 60000);
            updateGuoqiTimes();



            const downPemA = document.querySelectorAll('a.downPem');
            downPemA.forEach(function (i) {
                i.addEventListener('click', function (event) {
                event.preventDefault();
                const dataId = this.getAttribute('data-id');
                const pemPre = document.getElementById('td-pem-' + dataId);
                const domainPre = document.getElementById('td-domain-' + dataId);

                const domains = domainPre.textContent || domainPre.innerText;
                const pem = pemPre.textContent || pemPre.innerText;
                const blob = new Blob([pem], { type: 'application/x-pem-file' });
                const downloadLink = document.createElement('a');
                downloadLink.href = window.URL.createObjectURL(blob);
                downloadLink.download = 'Certple_' + domains + '.pem';
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);
                    window.URL.revokeObjectURL(downloadLink.href);
                });
            });

            const downKeyA = document.querySelectorAll('a.downKey');
            downKeyA.forEach(function (i) {
                i.addEventListener('click', function (event) {
                event.preventDefault();
                const dataId = this.getAttribute('data-id');
                const keyPre = document.getElementById('td-key-' + dataId);
                const domainPre = document.getElementById('td-domain-' + dataId);

                const domains = domainPre.textContent || domainPre.innerText;
                const pem = keyPre.textContent || keyPre.innerText;
                const blob = new Blob([pem], { type: 'application/x-key-file' });
                const downloadLink = document.createElement('a');
                downloadLink.href = window.URL.createObjectURL(blob);
                downloadLink.download = 'Certple_' + domains + '.key';
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);
                    window.URL.revokeObjectURL(downloadLink.href);
                });
            });

            const deleteLinks = document.querySelectorAll('.delete');
            deleteLinks.forEach(i => {
                i.addEventListener('click', async function (event) {
                event.preventDefault();
                const dataIndex = this.getAttribute('data-id');
                if (confirm('您确定要删除吗？此操作将不可逆 ...')) {
                    data.splice(dataIndex, 1);
                    await setStoredValue('q-manageDataPairs', JSON.stringify(data));
                    tc('正在删除 ...', 1000);
                    setTimeout(() => {
                        window.location.reload();
                    }, 1500);
                };
                });
            });

            const updateLinks = document.querySelectorAll('.update');
            updateLinks.forEach(i => {
                i.addEventListener('click', function (event) {
                event.preventDefault();
                const dataIndex = this.getAttribute('data-id');
                const domainPre = document.getElementById('td-domain-' + dataIndex);

                const domains = domainPre.textContent || domainPre.innerText;
                    window.location.href = `/?domain=${domains}&type=0`;
                });
            });
        };

        init().catch(() => {
            tc('证书管理页加载失败，请刷新后重试。', 3000);
        });

        return () => {
            if (expiryTimer !== null) {
                window.clearInterval(expiryTimer);
            }
        };
    }, []);

    return (<>

        <Head>
            <title>{`证书管理 - ${dTitle}`}</title>
        </Head>
        <h1 className='fw-bold mb-4'>证书管理</h1>
        <div className='q-table'>
            <table>
                <thead>
                    <tr>
                        <td>序号</td>
                        <td>覆盖域名</td>
                        <td>预计到期时间</td>
                        <td>操作</td>
                    </tr>
                </thead>
                <tbody id="dataDiv"></tbody>
            </table>
        </div>

    </>)
};
