---
tags:
  - test/files
---

# Image sizes

Width: ![[dev-image-2.png|120]]

Width and height: ![[dev-image-2.png|200x60]]

Caption and width: ![[dev-image-2.png|caption|80]]

Markdown image: ![dev-image|80](dev-image-2.png)

Markdown image without size: ![dev-image](dev-image-2.png)

Path from the repository root: ![dev-image|60](images/dev-image-2.png)

Path with a parent folder: ![dev-image|60](images/../images/dev-image-2.png)

A folder that does not exist shows no image: ![dev-image](missing/dev-image-2.png)

Zero keeps the natural size: ![[dev-image-2.png|0]]

| In a table | Note |
|---|---|
| ![[dev-image-2.png\|40]] | sized in both modes |
| ![x\|40](images/dev-image-2.png) | markdown image |
| [[Image child\|a link]] | link with alias |

An embedded note from a folder keeps its own image path:

![[Image child]]

Video: ![[sample.mp4|150]]
