# Admin Dashboard Domain Language

Istilah kanonis yang digunakan lintas bounded context pada Admin Dashboard. Definisi ini membedakan konsep bisnis yang bentuk datanya dapat terlihat serupa tetapi memiliki ownership berbeda.

## Access Control

**Feature**:
Capability bernama yang terdaftar pada user-management service dan dapat diberikan kepada sebuah Role, misalnya `READ_ROLE` atau `UPDATE_PROFILE`.
_Avoid_: Permission, menu, route

**Feature Key**:
Identitas kanonis sebuah Feature yang digunakan untuk pemberian capability dan keputusan otorisasi.
_Avoid_: Feature name, Feature ID, route

**Feature Grant**:
Pemberian sebuah Feature kepada sebuah Role.
_Avoid_: Feature, Permission

**Role**:
Kumpulan Feature Grant bernama yang dapat diberikan kepada User Account.
_Avoid_: Permission, user group

**User Account**:
Akun yang dikelola administrator dan dapat diberi sebuah Role.
_Avoid_: Own Profile, Authenticated Principal

**Own Profile**:
Informasi pribadi milik pengguna yang sedang terautentikasi dan dapat dilihat atau diperbarui oleh pengguna tersebut. Own Profile bukan sumber Role atau Feature aktif.
_Avoid_: User Account, Authenticated Principal

**Permission**:
Istilah umum untuk menjelaskan izin kepada pengguna, bukan entity yang berdiri sendiri. Gunakan Feature atau Feature Grant ketika merujuk model bisnis yang konkret.
_Avoid_: Nama entity atau bounded context

## Authentication

**Authenticated Principal**:
Representasi identitas, Role, dan Feature aktif yang menjadi sumber keputusan otorisasi selama sebuah session.
_Avoid_: User Account, Own Profile
