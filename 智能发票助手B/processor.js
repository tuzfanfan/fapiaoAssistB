/**
 * Core Logic for PDF Parsing & Data Extraction
 */

export async function processFile(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    

    const page = await pdf.getPage(1);
    

    const textContent = await page.getTextContent();
    const fullText = textContent.items.map(item => item.str).join(' ');
    

    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    
    await page.render({ canvasContext: context, viewport: viewport }).promise;
    
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height);
    
    let amount = "0.00";
    let expenseType = "未分类";

    // 尝试从二维码中提取金额
    if (code) {
        const parts = code.data.split(',');
        if (parts.length >= 5) {
            amount = parseFloat(parts[4] || 0).toFixed(2);
        }
    }

    // 尝试从文本中提取费用类型
    const categoryMatch = fullText.match(/(项目名称|服务名称|货物或应税劳务)\s*[:：]?\s*([^\s\n]+)/);
    if (categoryMatch && categoryMatch[2]) {
        let extractedType = categoryMatch[2].replace(/[\/\\:*?"<>|]/g, '');
        // 处理包含星号的情况，如"*运输服务*客运服务费"，只保留"客运服务费"
        if (extractedType.includes('*')) {
            const parts = extractedType.split('*');
            // 过滤空字符串并取最后一个非空部分
            const validParts = parts.filter(part => part.trim() !== '');
            if (validParts.length > 0) {
                extractedType = validParts[validParts.length - 1].trim();
            }
        }
        // 过滤无效的费用类型
        const invalidTypes = ['单', '规格型号', '数量', '单价', '金额', '税率', '税额', '合计'];
        if (!invalidTypes.includes(extractedType) && extractedType.length > 1) {
            expenseType = extractedType.substring(0, 15);
        }
    }
    
    // 如果通过正则匹配没有得到有效的费用类型，尝试从关键词列表中匹配
    if (expenseType === "未分类") {
        // 尝试从关键词列表中匹配费用类型
        const keywords = ['餐饮', '交通', '住宿', '办公', '通讯', '加油', '电子产品', '服务费', '食品', '娱乐', '医疗', '教育', '旅行', '客运服务费', '运输服务'];
        for (const kw of keywords) {
            if (fullText.includes(kw)) {
                expenseType = kw;
                break;
            }
        }
    }

    // 如果二维码中没有提取到金额，尝试从文本中提取
    if (amount === "0.00") {
        const amountMatch = fullText.match(/(小写|合计|￥|¥)\s*[:：]?\s*(\d+\.\d{2})/);
        if (amountMatch && amountMatch[2]) {
            amount = amountMatch[2];
        }
    }

    return {
        amount,
        category: expenseType.trim() || '费用'
    };
}
