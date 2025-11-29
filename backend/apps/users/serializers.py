from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name')
        read_only_fields = ('id',)


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        username = attrs.get('username')
        password = attrs.get('password')

        if not username:
            raise serializers.ValidationError({
                'username': ['Логін обов\'язковий']
            })
        
        if not password:
            raise serializers.ValidationError({
                'password': ['Пароль обов\'язковий']
            })

        if username and password:
            user = authenticate(username=username, password=password)
            if not user:
                raise serializers.ValidationError({
                    'non_field_errors': ['Невірний логін або пароль']
                })
            if not user.is_active:
                raise serializers.ValidationError({
                    'non_field_errors': ['Обліковий запис користувача деактивовано']
                })
            attrs['user'] = user
        
        return attrs

