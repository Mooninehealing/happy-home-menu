# 快乐小家

一个私房菜单小应用，用来记录菜品、分类、点菜单据和备份。

## 使用

直接用浏览器打开 `index.html`，或用本地服务器运行：

```bash
python3 -m http.server 4175 --directory .
```

然后访问：

```text
http://127.0.0.1:4175/index.html
```

## 数据保存

数据保存在浏览器 `localStorage` 中。可以在应用里用“导出备份 / 导入备份”迁移数据。
