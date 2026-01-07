// 潮州话翻译器核心逻辑
class ChaozhouTranslator {
    constructor() {
        this.data = {
            dictionary: [],      // 词库
            grammarRules: [],    // 语法规则
            pronunciation: {},   // 字音库
            settings: {          // 设置
                theme: 'light',
                autoGrammar: true
            }
        };
        
        this.currentLang = 'mandarin';
        this.isLoading = false;
        
        this.init();
    }
    
    async init() {
        await this.loadData();
        this.setupEventListeners();
        this.renderDictionary();
        this.updateStats();
        this.applyTheme();
    }
    
    async loadData() {
        try {
            // 尝试从 localStorage 加载数据
            const saved = localStorage.getItem('chaozhouTranslatorData');
            if (saved) {
                this.data = JSON.parse(saved);
            } else {
                // 加载初始数据
                const response = await fetch('data.json');
                this.data = await response.json();
                this.saveData();
            }
        } catch (error) {
            console.error('加载数据失败:', error);
            this.loadDefaultData();
        }
    }
    
    loadDefaultData() {
        // 默认数据
        this.data = {
            dictionary: [
                {
                    id: 1,
                    czh: "你好",
                    mandarin: "你好",
                    category: "common",
                    notes: "基本问候语",
                    posTags: [{word: "你", pos: "Pron"}, {word: "好", pos: "Adj"}],
                    syntax: "S+V",
                    usageCount: 0
                },
                {
                    id: 2,
                    czh: "食饱未",
                    mandarin: "吃过了吗",
                    category: "common",
                    notes: "潮汕人常用问候语，相当于问好",
                    posTags: [{word: "食", pos: "V"}, {word: "饱", pos: "Adj"}, {word: "未", pos: "Aux"}],
                    syntax: "V+Adj+Aux",
                    usageCount: 0
                }
            ],
            grammarRules: [
                {
                    id: 1,
                    pattern: "V+Adj+Aux",
                    description: "动词+形容词+助词疑问句式",
                    examples: ["食饱未", "睇清楚未", "做完成未"],
                    category: "疑问句"
                }
            ],
            pronunciation: {
                "你": ["le2", "li2"],
                "好": ["ho2"],
                "食": ["ziah8"],
                "饱": ["ba2"],
                "未": ["bue7"],
                "我": ["ua2"],
                "伊": ["i1"]
            },
            settings: {
                theme: 'light',
                autoGrammar: true
            }
        };
    }
    
    saveData() {
        localStorage.setItem('chaozhouTranslatorData', JSON.stringify(this.data));
        this.updateStats();
    }
    
    setupEventListeners() {
        // 翻译按钮
        document.getElementById('translateBtn').addEventListener('click', () => this.translate());
        
        // 语言切换
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentLang = e.target.dataset.lang;
            });
        });
        
        // 交换语言
        document.getElementById('swapLanguages').addEventListener('click', () => {
            const input = document.getElementById('inputText').value;
            const output = document.getElementById('outputText').value;
            
            document.getElementById('inputText').value = output;
            document.getElementById('outputText').value = input;
            
            // 切换语言方向
            const buttons = document.querySelectorAll('.lang-btn');
            buttons.forEach(btn => btn.classList.toggle('active'));
            this.currentLang = this.currentLang === 'mandarin' ? 'chaozhou' : 'mandarin';
        });
        
        // 清空输入
        document.getElementById('clearInput').addEventListener('click', () => {
            document.getElementById('inputText').value = '';
            document.getElementById('outputText').value = '';
            this.updateCharCount();
            this.clearAnalysis();
        });
        
        // 复制输出
        document.getElementById('copyOutput').addEventListener('click', () => {
            const output = document.getElementById('outputText');
            output.select();
            document.execCommand('copy');
            this.showToast('翻译结果已复制到剪贴板');
        });
        
        // 添加词条
        document.getElementById('addEntry').addEventListener('click', () => this.showEntryModal());
        
        // 搜索切换
        document.getElementById('searchToggle').addEventListener('click', () => {
            document.querySelector('.search-box').classList.toggle('hidden');
        });
        
        // 实时搜索
        document.getElementById('searchDictionary').addEventListener('input', (e) => {
            this.searchDictionary(e.target.value);
        });
        
        // 分类搜索
        document.getElementById('searchCategory').addEventListener('change', (e) => {
            this.searchDictionary(document.getElementById('searchDictionary').value, e.target.value);
        });
        
        // 输入字符计数
        document.getElementById('inputText').addEventListener('input', (e) => {
            this.updateCharCount();
        });
        
        // 主题切换
        document.getElementById('toggleTheme').addEventListener('click', () => {
            this.toggleTheme();
        });
        
        // 导入导出
        document.getElementById('importData').addEventListener('click', () => {
            document.getElementById('fileImport').click();
        });
        
        document.getElementById('exportData').addEventListener('click', () => {
            this.exportData();
        });
        
        document.getElementById('fileImport').addEventListener('change', (e) => {
            this.importData(e.target.files[0]);
        });
        
        // 模态框
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('entryModal').classList.add('hidden');
            });
        });
        
        // 表单提交
        document.getElementById('entryForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEntry();
        });
        
        // Tab切换
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.target.dataset.tab;
                this.switchTab(tab);
            });
        });
        
        // 监听回车翻译
        document.getElementById('inputText').addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                this.translate();
            }
        });
    }
    
    async translate() {
        const input = document.getElementById('inputText').value.trim();
        if (!input) return;
        
        this.isLoading = true;
        this.showLoading();
        
        try {
            let result;
            
            if (this.currentLang === 'mandarin') {
                result = await this.translateToChaozhou(input);
            } else {
                result = await this.translateToMandarin(input);
            }
            
            document.getElementById('outputText').value = result.translation;
            this.analyzeSentence(result);
            
            // 更新使用次数
            if (result.matchedEntry) {
                result.matchedEntry.usageCount = (result.matchedEntry.usageCount || 0) + 1;
                this.saveData();
            }
            
        } catch (error) {
            console.error('翻译错误:', error);
            document.getElementById('outputText').value = '翻译失败，请检查输入或添加词条';
        } finally {
            this.isLoading = false;
            this.hideLoading();
        }
    }
    
    async translateToChaozhou(text) {
        // 1. 尝试完全匹配
        const exactMatch = this.data.dictionary.find(entry => 
            entry.mandarin === text
        );
        
        if (exactMatch) {
            return {
                translation: exactMatch.czh,
                matchedEntry: exactMatch,
                analysis: this.analyzeEntry(exactMatch)
            };
        }
        
        // 2. 尝试分词匹配
        const words = this.segmentText(text);
        let translation = '';
        const matchedEntries = [];
        
        for (const word of words) {
            const entry = this.data.dictionary.find(e => 
                e.mandarin === word || e.mandarin.includes(word)
            );
            
            if (entry) {
                translation += entry.czh;
                matchedEntries.push(entry);
            } else {
                // 尝试逐字翻译
                const charTranslation = await this.translateCharacter(word);
                translation += charTranslation || word;
            }
        }
        
        // 3. 尝试应用语法规则
        if (this.data.settings.autoGrammar && matchedEntries.length >= 2) {
            translation = this.applyGrammarRules(translation, matchedEntries);
        }
        
        return {
            translation,
            matchedEntry: matchedEntries[0],
            analysis: {
                words,
                matchedEntries,
                syntax: this.detectSyntax(matchedEntries)
            }
        };
    }
    
    async translateToMandarin(text) {
        // 类似 translateToChaozhou 但反向
        const exactMatch = this.data.dictionary.find(entry => 
            entry.czh === text
        );
        
        if (exactMatch) {
            return {
                translation: exactMatch.mandarin,
                matchedEntry: exactMatch,
                analysis: this.analyzeEntry(exactMatch)
            };
        }
        
        // 分词和匹配逻辑...
        return {
            translation: '暂未找到匹配翻译',
            matchedEntry: null,
            analysis: null
        };
    }
    
    segmentText(text) {
        // 简单的分词算法，实际应该更复杂
        const words = [];
        let current = '';
        
        for (const char of text) {
            current += char;
            // 检查当前累积的字符串是否在词典中
            const match = this.data.dictionary.find(entry => 
                entry.mandarin.startsWith(current)
            );
            
            if (!match && current.length > 1) {
                words.push(current.slice(0, -1));
                current = char;
            }
        }
        
        if (current) words.push(current);
        return words;
    }
    
    translateCharacter(char) {
        // 查找单字翻译
        const entry = this.data.dictionary.find(e => 
            e.mandarin === char && e.czh.length === 1
        );
        return entry ? entry.czh : null;
    }
    
    analyzeSentence(result) {
        // 更新所有分析标签页
        this.updateParsingTab(result);
        this.updatePronunciationTab(result);
        this.updateGrammarTab(result);
        this.updateExamplesTab(result);
    }
    
    updateParsingTab(result) {
        const parsingTab = document.querySelector('#parsing-tab .sentence-diagram');
        
        if (result.analysis && result.analysis.matchedEntries) {
            let structureHTML = '<div class="sentence-structure">';
            let breakdownHTML = '<div class="word-breakdown">';
            
            result.analysis.matchedEntries.forEach(entry => {
                structureHTML += `<span class="syntax-tag">${entry.syntax || '未知'}</span>`;
                
                if (entry.posTags) {
                    entry.posTags.forEach(tag => {
                        breakdownHTML += `
                            <div class="word-tag">
                                <span class="word-char">${tag.word}</span>
                                <span class="word-pos">${tag.pos}</span>
                            </div>
                        `;
                    });
                }
            });
            
            structureHTML += '</div>';
            breakdownHTML += '</div>';
            
            parsingTab.innerHTML = structureHTML + breakdownHTML;
        }
    }
    
    updatePronunciationTab(result) {
        const pronTab = document.querySelector('#pronunciation-tab');
        const grid = pronTab.querySelector('.pronunciation-grid');
        const ipaText = pronTab.querySelector('.ipa-text');
        
        if (result.translation) {
            let gridHTML = '';
            let ipaHTML = '';
            
            for (const char of result.translation) {
                const pronunciations = this.data.pronunciation[char];
                if (pronunciations) {
                    gridHTML += `
                        <div class="pronunciation-item">
                            <div class="char">${char}</div>
                            <div class="pinyin">${pronunciations[0]}</div>
                        </div>
                    `;
                    ipaHTML += `/${pronunciations[0]}/ `;
                }
            }
            
            grid.innerHTML = gridHTML;
            ipaText.textContent = ipaHTML;
        }
    }
    
    updateGrammarTab(result) {
        const grammarTab = document.querySelector('#grammar-tab');
        const rulesContainer = grammarTab.querySelector('.grammar-rules');
        const examplesContainer = grammarTab.querySelector('.grammar-examples');
        
        if (result.analysis && result.analysis.syntax) {
            const matchingRules = this.data.grammarRules.filter(rule => 
                rule.pattern === result.analysis.syntax
            );
            
            if (matchingRules.length > 0) {
                rulesContainer.innerHTML = matchingRules.map(rule => `
                    <div class="grammar-rule">
                        <h4>${rule.category}: ${rule.pattern}</h4>
                        <p>${rule.description}</p>
                    </div>
                `).join('');
                
                examplesContainer.innerHTML = matchingRules.map(rule => `
                    <div class="grammar-example">
                        <strong>例句：</strong>${rule.examples.join('、')}
                    </div>
                `).join('');
            }
        }
    }
    
    updateExamplesTab(result) {
        const examplesTab = document.querySelector('#examples-tab .examples-list');
        
        if (result.analysis && result.analysis.syntax) {
            const similarEntries = this.data.dictionary.filter(entry => 
                entry.syntax === result.analysis.syntax && 
                entry.id !== result.matchedEntry?.id
            ).slice(0, 5);
            
            examplesTab.innerHTML = similarEntries.map(entry => `
                <div class="example-entry">
                    <div class="example-czh">${entry.czh}</div>
                    <div class="example-mandarin">${entry.mandarin}</div>
                    <small class="example-category">${this.getCategoryName(entry.category)}</small>
                </div>
            `).join('');
        }
    }
    
    analyzeEntry(entry) {
        return {
            words: entry.czh.split(''),
            syntax: entry.syntax,
            posTags: entry.posTags || []
        };
    }
    
    detectSyntax(entries) {
        // 简单的语法模式检测
        const posSequence = entries.flatMap(entry => 
            entry.posTags ? entry.posTags.map(tag => tag.pos) : []
        );
        return posSequence.join('+');
    }
    
    applyGrammarRules(text, entries) {
        const syntax = this.detectSyntax(entries);
        const rule = this.data.grammarRules.find(r => r.pattern === syntax);
        
        if (rule) {
            // 应用语法调整
            return text;
        }
        return text;
    }
    
    showEntryModal(entry = null) {
        const modal = document.getElementById('entryModal');
        const form = document.getElementById('entryForm');
        
        if (entry) {
            // 编辑现有词条
            document.getElementById('czhSentence').value = entry.czh;
            document.getElementById('mandarinSentence').value = entry.mandarin;
            document.getElementById('entryCategory').value = entry.category;
            document.getElementById('entryNotes').value = entry.notes || '';
            document.getElementById('syntaxPattern').value = entry.syntax || '';
            
            // 更新词性标注
            this.updatePosTags(entry.posTags || []);
        } else {
            // 新增词条
            form.reset();
            this.updatePosTags([]);
        }
        
        modal.classList.remove('hidden');
    }
    
    updatePosTags(posTags) {
        const container = document.getElementById('wordTagsContainer');
        
        if (posTags.length === 0) {
            container.innerHTML = '<div class="no-tags">暂无词性标注</div>';
            return;
        }
        
        container.innerHTML = posTags.map(tag => `
            <div class="word-tag-input">
                <span class="word-display">${tag.word}</span>
                <input type="text" value="${tag.pos}" placeholder="词性" 
                       data-word="${tag.word}" maxlength="4">
            </div>
        `).join('');
    }
    
    saveEntry() {
        const czh = document.getElementById('czhSentence').value.trim();
        const mandarin = document.getElementById('mandarinSentence').value.trim();
        const category = document.getElementById('entryCategory').value;
        const notes = document.getElementById('entryNotes').value.trim();
        const syntax = document.getElementById('syntaxPattern').value.trim();
        
        // 收集词性标注
        const posInputs = document.querySelectorAll('#wordTagsContainer input');
        const posTags = Array.from(posInputs).map(input => ({
            word: input.dataset.word,
            pos: input.value.trim().toUpperCase()
        })).filter(tag => tag.pos);
        
        const newEntry = {
            id: Date.now(),
            czh,
            mandarin,
            category,
            notes,
            posTags,
            syntax,
            usageCount: 0,
            createdAt: new Date().toISOString()
        };
        
        // 添加或更新
        const existingIndex = this.data.dictionary.findIndex(e => e.czh === czh);
        if (existingIndex >= 0) {
            this.data.dictionary[existingIndex] = newEntry;
        } else {
            this.data.dictionary.push(newEntry);
        }
        
        // 自动语法归纳
        if (this.data.settings.autoGrammar && syntax) {
            this.updateGrammarRules(syntax, posTags, czh);
        }
        
        this.saveData();
        this.renderDictionary();
        document.getElementById('entryModal').classList.add('hidden');
        
        this.showToast('词条保存成功');
    }
    
    updateGrammarRules(syntax, posTags, example) {
        const existingRule = this.data.grammarRules.find(rule => rule.pattern === syntax);
        
        if (existingRule) {
            if (!existingRule.examples.includes(example)) {
                existingRule.examples.push(example);
            }
        } else {
            // 检查是否有足够相似的句子
            const similarEntries = this.data.dictionary.filter(entry => 
                entry.syntax === syntax && entry.id !== example.id
            );
            
            if (similarEntries.length >= 2) { // 至少3个类似句子
                const newRule = {
                    id: Date.now(),
                    pattern: syntax,
                    description: this.generateGrammarDescription(posTags),
                    examples: [example, ...similarEntries.map(e => e.czh)],
                    category: this.detectGrammarCategory(posTags),
                    confidence: 0.8
                };
                
                this.data.grammarRules.push(newRule);
                this.showToast('发现新语法规则，已添加到语法库');
            }
        }
    }
    
    generateGrammarDescription(posTags) {
        const descriptions = {
            'N+V': '名词+动词构成主谓结构',
            'V+O': '动词+宾语构成动宾结构',
            'Adj+N': '形容词+名词构成定中结构',
            'Adv+V': '副词+动词构成状中结构'
        };
        
        const pattern = posTags.map(tag => tag.pos).join('+');
        return descriptions[pattern] || `${pattern} 句式结构`;
    }
    
    detectGrammarCategory(posTags) {
        const hasQuestion = posTags.some(tag => tag.word === '未' || tag.word === '吗');
        return hasQuestion ? '疑问句' : '陈述句';
    }
    
    searchDictionary(query, category = 'all') {
        const filtered = this.data.dictionary.filter(entry => {
            const matchesQuery = !query || 
                entry.czh.includes(query) || 
                entry.mandarin.includes(query) ||
                entry.notes?.includes(query);
            
            const matchesCategory = category === 'all' || entry.category === category;
            
            return matchesQuery && matchesCategory;
        });
        
        this.renderDictionary(filtered);
    }
    
    renderDictionary(entries = null) {
        const list = document.querySelector('.dictionary-list');
        const data = entries || this.data.dictionary;
        
        list.innerHTML = data.map(entry => `
            <div class="dictionary-entry ${entry.category}" 
                 onclick="translator.showEntryModal(${JSON.stringify(entry).replace(/"/g, '&quot;')})">
                <div class="entry-header">
                    <strong>${entry.czh}</strong>
                    <span class="entry-category">${this.getCategoryName(entry.category)}</span>
                </div>
                <div class="entry-translation">${entry.mandarin}</div>
                ${entry.notes ? `<div class="entry-notes">${entry.notes}</div>` : ''}
                <div class="entry-footer">
                    <small>使用次数: ${entry.usageCount || 0}</small>
                </div>
            </div>
        `).join('');
    }
    
    getCategoryName(category) {
        const names = {
            'common': '常用句',
            'idiom': '俗语/成语',
            'special': '特殊句式',
            'custom': '自定义'
        };
        return names[category] || category;
    }
    
    updateStats() {
        document.getElementById('entryCount').textContent = this.data.dictionary.length;
        document.getElementById('grammarCount').textContent = this.data.grammarRules.length;
        document.getElementById('pronunciationCount').textContent = Object.keys(this.data.pronunciation).length;
    }
    
    toggleTheme() {
        const theme = document.documentElement.dataset.theme || 'light';
        const newTheme = theme === 'light' ? 'dark' : 'light';
        
        document.documentElement.dataset.theme = newTheme;
        this.data.settings.theme = newTheme;
        this.saveData();
        
        const icon = document.querySelector('#toggleTheme i');
        icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }
    
    applyTheme() {
        if (this.data.settings.theme === 'dark') {
            document.documentElement.dataset.theme = 'dark';
            const icon = document.querySelector('#toggleTheme i');
            icon.className = 'fas fa-sun';
        }
    }
    
    exportData() {
        const dataStr = JSON.stringify(this.data, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        
        const url = URL.createObjectURL(dataBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chaozhou-translator-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('数据导出成功');
    }
    
    importData(file) {
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                
                // 合并数据
                this.data.dictionary = [...this.data.dictionary, ...importedData.dictionary];
                this.data.grammarRules = [...this.data.grammarRules, ...importedData.grammarRules];
                this.data.pronunciation = {...this.data.pronunciation, ...importedData.pronunciation};
                
                // 去重
                this.data.dictionary = this.removeDuplicates(this.data.dictionary, 'czh');
                this.data.grammarRules = this.removeDuplicates(this.data.grammarRules, 'pattern');
                
                this.saveData();
                this.renderDictionary();
                this.showToast('数据导入成功');
                
            } catch (error) {
                console.error('导入失败:', error);
                this.showToast('导入失败，请检查文件格式', 'error');
            }
        };
        reader.readAsText(file);
    }
    
    removeDuplicates(array, key) {
        const seen = new Set();
        return array.filter(item => {
            const value = item[key];
            if (seen.has(value)) {
                return false;
            }
            seen.add(value);
            return true;
        });
    }
    
    switchTab(tabName) {
        // 更新标签按钮
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        
        // 更新内容面板
        document.querySelectorAll('.tab-pane').forEach(pane => {
            pane.classList.toggle('active', pane.id === `${tabName}-tab`);
        });
    }
    
    updateCharCount() {
        const input = document.getElementById('inputText');
        const count = input.value.length;
        document.querySelector('.char-count').textContent = `${count}/500`;
    }
    
    showLoading() {
        const btn = document.getElementById('translateBtn');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 翻译中...';
        btn.disabled = true;
    }
    
    hideLoading() {
        const btn = document.getElementById('translateBtn');
        btn.innerHTML = '<i class="fas fa-exchange-alt"></i> 翻译';
        btn.disabled = false;
    }
    
    showToast(message, type = 'success') {
        // 创建toast元素
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#e74c3c' : '#27ae60'};
            color: white;
            padding: 12px 20px;
            border-radius: 4px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => document.body.removeChild(toast), 300);
        }, 3000);
    }
    
    clearAnalysis() {
        // 清空所有分析标签页
        document.querySelectorAll('.tab-pane').forEach(pane => {
            pane.innerHTML = '';
        });
    }
}

// 初始化应用
let translator;

document.addEventListener('DOMContentLoaded', () => {
    translator = new ChaozhouTranslator();
    
    // 添加一些CSS动画
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        .word-tag-input {
            transition: all 0.2s ease;
        }
        .word-tag-input:hover {
            transform: scale(1.05);
        }
    `;
    document.head.appendChild(style);
});